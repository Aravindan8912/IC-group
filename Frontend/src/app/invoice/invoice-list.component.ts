import { Component, OnInit, Input, OnChanges, SimpleChanges, ChangeDetectionStrategy, OnDestroy } from '@angular/core';
import { NzMessageService } from 'ng-zorro-antd/message';
import { InvoiceService } from './invoice.service';
import { InvoicePdfService } from './invoice-pdf.service';
import { InvoiceData } from '../models/invoice.model';
import { Router, ActivatedRoute } from '@angular/router';
import { AddSearchState, ClearSearchState } from '../shared/states/search.state';
import { Store } from '@ngxs/store';
import { BehaviorSubject, Observable, of, Subject } from 'rxjs';
import { catchError, distinctUntilChanged, map, shareReplay, startWith, switchMap, tap, filter, takeUntil } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';
import { INzTableSearch, ISearch, NzTableSearch } from '../utilities/nz-table.adapter';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { PaymentService } from '../payment/payment.service';

type InvoiceField = 'name' | 'plan' | 'invoiceNumber';
type InvoiceStatusFilter = 'all' | 'Paid' | 'Draft';

interface InvoiceToolbarSearch extends ISearch {
  field: InvoiceField;
  records: InvoiceStatusFilter;
}

const INVOICE_FIELD_LIST: Record<InvoiceField, string> = {
  name: 'Name',
  plan: 'Plan',
  invoiceNumber: 'Invoice Number'
};

@Component({
  selector: 'app-invoice-list',
  templateUrl: './invoice-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class InvoiceListComponent implements OnInit, OnChanges, OnDestroy {
  private static STATE_KEY = 'InvoiceList';

  letters: string[] = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  @Input() selectedLetter = '';
  @Input() selectedField: string = 'name';
  @Input() searchText = '';
  @Input() status: InvoiceStatusFilter = 'all';
  @Input() pageIndex = 1;
  @Input() pageSize = 25;
  @Input() toolbarVisible = true;
  activeTab: 'subscription' | 'invoices' | 'payment' = 'invoices';
  primaryButtonLabel = 'Add Invoice';

  private readonly state$ = new BehaviorSubject<InvoiceListState>(this.restoreState());
  private readonly vmStream$ = this.createViewModelStream();
  private readonly destroy$ = new Subject<void>();
  readonly statusRecordTypes = [
    { label: 'All', value: 'all' },
    { label: 'Unpaid', value: 'Unpaid' },
    { label: 'Processing', value: 'Processing' },
    { label: 'Paid', value: 'Paid' }
  ];
  toolbarSearch: InvoiceToolbarSearch = this.createToolbarSearch(this.state$.value);
  readonly vm = toSignal(this.vmStream$, { initialValue: this.createInitialVm() });

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private invoiceService: InvoiceService, 
    private pdfService: InvoicePdfService, 
    private message: NzMessageService,
    private store: Store,
    private authService: AuthService,
    private paymentService: PaymentService
  ) {}

  get isClient(): boolean {
    return this.authService.getAccountTypeId() === AccountTypeId.Client;
  }

  /**
   * Check if user can view invoices/payments
   * Allows AccountTypeId: 1 (ICGroup/Admin), 2 (Client), 3 (District), 4 (School)
   * @returns true if user is ICGroup, Client, District, or School
   */
  canView(): boolean {
    const accountTypeId = this.authService.getAccountTypeId();
    return accountTypeId === AccountTypeId.ICGroup ||
           accountTypeId === AccountTypeId.Client || 
           accountTypeId === AccountTypeId.District || 
           accountTypeId === AccountTypeId.School;
  }

  /**
   * Check if payment method allows online payment (ACH or Card only)
   * Payment Method IDs: 1=ACH, 2=CARD, 3=CHECK
   * @param invoice Invoice row to check
   * @returns true if payment method is ACH or Card
   */
  canPayOnline(invoice: InvoiceRow): boolean {
    if (!invoice) return false;
    
    // Check by payment method ID (preferred)
    if (invoice.paymentMethodId) {
      // ID 1 = ACH, ID 2 = CARD (Credit Card)
      return invoice.paymentMethodId === 1 || invoice.paymentMethodId === 2;
    }
    
    // Fallback: check by payment method name (case-insensitive)
    const paymentMethodName = (invoice.paymentMethod || '').toUpperCase();
    return paymentMethodName === 'ACH' || 
           paymentMethodName === 'CARD' || 
           paymentMethodName === 'CREDIT CARD';
  }

  get vm$(): Observable<InvoiceListViewModel> {
    return this.vmStream$;
  }

  onCreateClicked(): void {
    this.router.navigate(['/ic-group/subscriptions/invoice/add']);
  }

  ngOnInit(): void {
    this.loadInvoices();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Reload data when search parameters change from parent
    // Note: searchText changes on every keystroke, but we should only reload when user explicitly searches
    // This will be triggered when onSearchClicked() is called in parent
    if (changes['searchText']) {
      // Only reload if not the initial value change (avoid reload on component init)
      if (!changes['searchText'].firstChange && changes['searchText'].previousValue !== changes['searchText'].currentValue) {
        this.loadInvoices(false); // Don't reset page when just searching
      }
    }
    if (changes['selectedField'] && !changes['selectedField'].firstChange) {
      this.loadInvoices();
    }
    if (changes['status'] && !changes['status'].firstChange) {
      this.loadInvoices();
    }
    if (changes['selectedLetter'] && !changes['selectedLetter'].firstChange) {
      this.loadInvoices();
    }
    if (changes['pageIndex'] && !changes['pageIndex'].firstChange) {
      this.loadInvoices(false);
    }
    if (changes['pageSize'] && !changes['pageSize'].firstChange) {
      this.loadInvoices();
    }
  }

  onSortOrderChange(key: 'invoiceNumber' | 'clientName', order: string | null): void {
    // Sorting is now handled server-side via API
    // Trigger a fresh API call when sort order changes
    if (!order) {
      return;
    }

    this.patchState({
      sortField: key,
      sortDirection: order === 'ascend' ? 'ASC' : 'DESC',
      pageIndex: 1
    });
  }

  onSearch(): void {
    this.pageIndex = 1;
    this.loadInvoices(true);
  }

  onStatusFilter(): void {
    this.pageIndex = 1;
    this.loadInvoices(true);
  }

  onToolbarSearch(search: ISearch): void {
    const rawValue = (search.value || '').trim();
    const selectedField = (search.field as InvoiceField) || 'name';
    const selectedLetter = search.isLetterSearch ? rawValue : '';
    const searchText = search.isLetterSearch ? '' : rawValue;
    const status = this.normalizeStatus(search.records);
    this.patchState({
      selectedField,
      searchText,
      status,
      selectedLetter,
      pageIndex: 1
    });
  }

  onToolbarReset(): void {
    this.patchState({
      selectedField: 'name',
      searchText: '',
      status: 'all',
      selectedLetter: '',
      pageIndex: 1
    });
  }

  onPageIndexChange(pageIndex: number): void {
    this.pageIndex = pageIndex;
    this.patchState({ pageIndex });
  }

  onPageSizeChange(pageSize: number): void {
    this.pageSize = pageSize;
    this.pageIndex = 1;
    this.patchState({ pageSize, pageIndex: 1 });
  }

  trackByInvoiceId(index: number, invoice: InvoiceRow): number {
    return invoice.id;
  }

  /**
   * Normalize invoice status to show only: Unpaid, Processing, Paid
   * Maps various backend statuses to these three display statuses
   */
  normalizeInvoiceStatus(status: string | null | undefined): 'Unpaid' | 'Processing' | 'Paid' {
    if (!status) return 'Unpaid';
    
    const statusLower = status.toLowerCase();
    
    // Map to Paid
    if (statusLower === 'paid') {
      return 'Paid';
    }
    
    // Map to Processing
    if (statusLower === 'processing' || 
        statusLower === 'pending' || 
        statusLower === 'sent') {
      return 'Processing';
    }
    
    // Everything else is Unpaid (Draft, Overdue, Cancelled, etc.)
    return 'Unpaid';
  }

  getStatusColor(status: string): string {
    const normalizedStatus = this.normalizeInvoiceStatus(status);
    
    switch (normalizedStatus) {
      case 'Paid':
        return 'green';
      case 'Processing':
        return 'blue';
      case 'Unpaid':
        return 'orange';
      default:
        return 'orange';
    }
  }

  isValidDate(date: any): boolean {
    if (!date) return false;
    if (!(date instanceof Date)) return false;
    return !isNaN(date.getTime());
  }

  viewInvoice(id: number): void {
    const accountTypeId = this.authService.getAccountTypeId();

    if (accountTypeId === AccountTypeId.Client) {
      // For clients, use query params to show invoice view within the subscription list layout
      const currentRoute = this.router.url.split('?')[0];
      const queryParams = { ...this.route?.snapshot?.queryParams, invoiceId: id };
      this.router.navigate([currentRoute], { queryParams, replaceUrl: false }).then(() => {
        this.store.dispatch(new ClearSearchState(['InvoiceList']));
      });
    } else if (accountTypeId === AccountTypeId.District || accountTypeId === AccountTypeId.School) {
      // School portal route (similar structure to client)
      const accountId = this.authService.getAccountId();
      const parentAccountId = this.authService.getParentAccountId();
      const route = ['/school-portal', parentAccountId, 'schools', accountId, 'subscription', 'invoice', 'view', id];
      this.router.navigate(route).then(() => {
        this.store.dispatch(new ClearSearchState(['InvoiceList']));
      });
    } else {
      // Admin/ICGroup route: /ic-group/subscriptions/invoice/view/:invoiceId
      const route = ['/ic-group/subscriptions/invoice/view', id];
      this.router.navigate(route).then(() => {
        this.store.dispatch(new ClearSearchState(['InvoiceList']));
      });
    }
  }

  payInvoice(invoiceId: number): void {
    // Show loading message
    const loadingMessageId = this.message.loading('Creating payment session...', { nzDuration: 0 }).messageId;

    // First, get invoice details to determine payment method
    this.invoiceService.getInvoice(invoiceId, true).subscribe({
      next: (invoice) => {
        // Get payment method ID from invoice (handle both camelCase and snake_case)
        // Payment Method IDs: 1=ACH, 2=CARD (Credit Card), 3=CHECK
        // Only ACH and CARD are allowed for online payment (checked by canPayOnline)
        const invoiceAny = invoice as any; // Type assertion to handle snake_case from backend
        const paymentMethodId = invoice.paymentMethodId || 
                               invoiceAny.payment_method_id ||
                               invoice.paymentMethod?.id ||
                               invoiceAny.payment_method?.id;

        if (!paymentMethodId || (paymentMethodId !== 1 && paymentMethodId !== 2)) {
          this.message.remove(loadingMessageId);
          // Fallback: try to determine payment method from name
          const paymentMethodName = (invoice.paymentMethod?.name || invoiceAny.payment_method?.name || '').toUpperCase();
          let fallbackPaymentMethodId: number | null = null;
          
          if (paymentMethodName === 'ACH') {
            fallbackPaymentMethodId = 1;
          } else if (paymentMethodName === 'CARD' || paymentMethodName === 'CREDIT CARD') {
            fallbackPaymentMethodId = 2;
          }
          
          if (!fallbackPaymentMethodId) {
            this.message.error('Payment method not found. Cannot process payment.');
            return;
          }
          
          // Use fallback payment method ID
          this.createPaymentCheckoutAndOpen(invoiceId, fallbackPaymentMethodId, loadingMessageId);
          return;
        }

        // Create payment checkout to get fresh payment URL from Bill.com
        this.createPaymentCheckoutAndOpen(invoiceId, paymentMethodId, loadingMessageId);
      },
      error: (err) => {
        this.message.remove(loadingMessageId);
        const errorMessage = err.error?.message || err.error?.details || err.message || 'Failed to load invoice details.';
        this.message.error(errorMessage);
      }
    });
  }

  /**
   * Create payment checkout for manual payment and refresh the invoice list
   */
  private createPaymentCheckoutAndOpen(invoiceId: number, paymentMethodId: number, loadingMessageId: string): void {
    this.paymentService.createPaymentCheckout(invoiceId, paymentMethodId).subscribe({
      next: (response) => {
        this.message.remove(loadingMessageId);
        const successMessage = response.message || 'Payment processed successfully. Invoice has been marked as paid.';
        this.message.success(successMessage);
        // Reload invoices to reflect updated status
        this.loadInvoices(false);
      },
      error: (err) => {
        this.message.remove(loadingMessageId);
        const errorMessage = err.error?.message || err.error?.details || err.message || 'Failed to create payment checkout.';
        
        // Check if error indicates invoice is already paid
        if (errorMessage.toLowerCase().includes('already') && errorMessage.toLowerCase().includes('paid')) {
          this.message.error(`Invoice Already Paid: ${errorMessage}`);
        } else {
          this.message.error(`Payment Error: ${errorMessage}`);
        }
      }
    });
  }

  editInvoice(id: number): void {
    this.router.navigate(['/ic-group/subscriptions/invoice/edit', id]).then(() => {
      this.store.dispatch(new ClearSearchState(['InvoiceList']));
    });
  }

  addInvoice(): void {
    // Placeholder hook remains; not used for download button anymore
  }

  createPayment(id: number): void {
    // Redirect to Stripe Checkout using existing service in payment create logic is not accessible here, so just navigate to payment route or trigger download
    const origin = window.location.origin;
    // Minimal client action: reuse PDF service? Here keep navigation; Pay button in table can call downloadInvoice or navigate
  }

  loadInvoices(resetPage: boolean = true): void {
    const nextPageIndex = resetPage ? 1 : this.pageIndex;
    this.patchState({
      selectedField: this.selectedField,
      searchText: this.searchText,
      status: this.status,
      selectedLetter: this.selectedLetter,
      pageIndex: nextPageIndex,
      pageSize: this.pageSize
    });
  }


  async downloadInvoice(invoice: InvoiceRow): Promise<void> {
    if (!invoice?.id) return;
    const inv = invoice as unknown as InvoiceData;
    if (!inv) return;
    const mId = this.message.loading('Preparing invoice...', { nzDuration: 0 }).messageId;
    try {
      await this.pdfService.download(inv);
      this.message.remove(mId);
      this.message.success('Invoice downloaded');
    } catch (e) {
      this.message.remove(mId);
      console.error('Error downloading invoice:', e);
      const errorMessage = e instanceof Error ? e.message : 'Unknown error occurred';
      this.message.error(`Failed to download invoice: ${errorMessage}`);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.state$.complete();
  }

  private createViewModelStream(): Observable<InvoiceListViewModel> {
    return this.state$.pipe(
      distinctUntilChanged((prev, curr) => this.areStatesEqual(prev, curr)),
      switchMap(state =>
        this.fetchInvoices(state).pipe(
          map(result => ({ ...result, state, loading: false })),
          tap(() => this.store.dispatch(new AddSearchState(InvoiceListComponent.STATE_KEY, this.createStoredSearch(state)))),
          catchError(() => of({ rows: [], total: 0, state, loading: false })),
          startWith({ rows: [], total: 0, state, loading: true })
        )
      ),
      shareReplay({ bufferSize: 1, refCount: true })
    );
  }

  private fetchInvoices(state: InvoiceListState): Observable<{ rows: InvoiceRow[]; total: number }> {
    // For client users, use account-based invoice API
    if (this.isClient) {
      const accountId = this.authService.getAccountId();
      return this.invoiceService.getInvoicesByAccountId(accountId).pipe(
        map(result => {
          let invoices = result.invoices || [];
          
          // Apply client-side filtering for search and status
          if (state.searchText && state.selectedField) {
            const searchLower = state.searchText.toLowerCase();
            invoices = invoices.filter((invoice: any) => {
              if (state.selectedField === 'invoiceNumber') {
                const invoiceNumber = invoice.invoiceNumber || invoice.invoice_number || '';
                return invoiceNumber.toLowerCase().includes(searchLower);
              } else if (state.selectedField === 'plan') {
                return invoice.subscription?.plan?.name?.toLowerCase().includes(searchLower);
              } else {
                return invoice.account?.name?.toLowerCase().includes(searchLower);
              }
            });
          }

          // Filter by status (using normalized status)
          if (state.status && state.status !== 'all') {
            invoices = invoices.filter((invoice: any) => {
              const rawStatus = invoice.status || 'Draft';
              const normalizedStatus = this.normalizeInvoiceStatus(rawStatus);
              return normalizedStatus === state.status;
            });
          }

          // Apply pagination
          const startIndex = (state.pageIndex - 1) * state.pageSize;
          const endIndex = startIndex + state.pageSize;
          const paginatedInvoices = invoices.slice(startIndex, endIndex);

          const rows = paginatedInvoices.map((invoice: any) => this.transformInvoiceToRow(invoice));
          return { rows, total: invoices.length };
        })
      );
    }

    // For admin users, use regular invoice API
    const params = this.createRequestParams(state);
    return this.invoiceService.getMany(params).pipe(
      map(result => {
        const isArrayResult = Array.isArray(result);
        const items = isArrayResult ? result : result?.data;
        const rawData = items || [];
        const rows = rawData.map((invoice: any) => this.transformInvoiceToRow(invoice));
        const total = isArrayResult ? rawData.length : ((result as any)?.total ?? (result as any)?.count ?? rawData.length);
        return { rows, total };
      })
    );
  }

  private transformInvoiceToRow(invoice: any): InvoiceRow {
    // Helper function to safely parse dates - returns null if invalid
    const parseDate = (dateValue: any): Date | null => {
      if (!dateValue) {
        return null;
      }
      const date = new Date(dateValue);
      // Check if date is valid
      if (isNaN(date.getTime())) {
        return null;
      }
      return date;
    };

    // Handle both snake_case (from backend API) and camelCase formats
    const invoiceNumber = invoice.invoiceNumber || invoice.invoice_number;
    const issuedDate = invoice.invoiceDate || invoice.issuedDate || invoice.issued_date;
    const paymentMethod = invoice.paymentMethod || invoice.payment_method;
    const paymentMethodName = paymentMethod?.name || invoice.paymentMethod?.name || 'N/A';
    // Handle payment method ID from various sources
    const paymentMethodId = invoice.paymentMethodId || 
                          invoice.payment_method_id || 
                          paymentMethod?.id ||
                          invoice.payment?.payment_method?.id;

    // Normalize status to show only: Unpaid, Processing, Paid
    const rawStatus = invoice.status || 'Draft';
    const normalizedStatus = this.normalizeInvoiceStatus(rawStatus);

    return {
      id: invoice.id,
      invoiceNumber: invoiceNumber || `INV-${invoice.id}`,
      clientName: invoice.account?.name || invoice.accountId || 'N/A',
      subscriptionPlan: invoice.subscription?.plan?.name || 'N/A',
      paymentMethod: paymentMethodName,
      paymentMethodId: paymentMethodId,
      amount: Number(invoice.amount) || 0,
      issuedDate: parseDate(issuedDate),
      dueDate: parseDate(invoice.dueDate || invoice.due_date),
      status: normalizedStatus, // Use normalized status
      statusColor: this.getStatusColor(rawStatus) // Get color based on normalized status
    } as InvoiceRow;
  }

  private createRequestParams(state: InvoiceListState): Record<string, any> {
    const filters: string[] = [];

    if (state.searchText) {
      // Backend uses aliases: 'a' for account, 'p' for plan
      const field = state.selectedField === 'plan' ? 'p.name' : state.selectedField === 'invoiceNumber' ? 'invoiceNumber' : 'a.name';
      filters.push(`${field}||$contL||${state.searchText}`);
    }

    if (state.selectedLetter) {
      // Backend uses aliases: 'a' for account, 'p' for plan
      const field = state.selectedField === 'plan' ? 'p.name' : state.selectedField === 'invoiceNumber' ? 'invoiceNumber' : 'a.name';
      filters.push(`${field}||$starts||${state.selectedLetter}`);
    }

    if (state.status && state.status !== 'all') {
      filters.push(`status||$eq||${state.status}`);
    }

    const params: Record<string, any> = {
      page: state.pageIndex,
      limit: state.pageSize,
      join: ['account', 'subscription', 'subscription.plan', 'paymentMethod']
    };

    if (filters.length) {
      params['filter'] = filters;
    }

    if (state.sortField) {
      // Backend uses alias 'a' for account
      const sortField = state.sortField === 'clientName' ? 'a.name' : 'invoiceNumber';
      const sortDirection = state.sortDirection ?? 'ASC';
      params['sort'] = [`${sortField},${sortDirection}`];
    }

    return params;
  }

  private restoreState(): InvoiceListState {
    const stored = this.store.selectSnapshot<StoredInvoiceSearch | undefined>(state => {
      return state.searches.storedSearches[InvoiceListComponent.STATE_KEY] as StoredInvoiceSearch | undefined;
    });

    const restored: InvoiceListState = {
      selectedLetter: stored?.search?.selectedLetter ?? this.selectedLetter ?? '',
      selectedField: stored?.search?.field ?? this.selectedField ?? 'name',
      searchText: stored?.search?.value ?? this.searchText ?? '',
      status: this.normalizeStatus(stored?.search?.records ?? this.status ?? 'all'),
      pageIndex: stored?.pageIndex ?? this.pageIndex ?? 1,
      pageSize: stored?.pageSize ?? this.pageSize ?? 25,
      sortField: stored?.sortField === 'account.name' ? 'clientName' : stored?.sortField === 'invoiceNumber' ? 'invoiceNumber' : undefined,
      sortDirection: stored?.sortDirection ?? 'ASC'
    };

    this.syncInputs(restored);
    this.syncToolbarSearch(restored);
    return restored;
  }

  private createStoredSearch(state: InvoiceListState): INzTableSearch {
    const search: InvoiceStoredSearch = {
      fieldList: {
        name: 'Name',
        plan: 'Plan',
        invoiceNumber: 'Invoice Number'
      },
      field: state.selectedField,
      value: state.searchText,
      isLetterSearch: !!state.selectedLetter,
      records: state.status || 'all',
      selectedLetter: state.selectedLetter
    };

    const mappedSortField = state.sortField === 'clientName' ? 'account.name' : 'invoiceNumber';
    const sortDirection = state.sortDirection ?? 'ASC';

    const tableSearch = new NzTableSearch<InvoiceStoredSearch>(search, mappedSortField, sortDirection, state.pageSize);
    tableSearch.pageIndex = state.pageIndex;
    return tableSearch;
  }

  private patchState(patch: Partial<InvoiceListState>): void {
    const current = this.state$.value;
    const next = { ...current, ...patch };
    if (!this.areStatesEqual(current, next)) {
      this.syncInputs(next);
      this.syncToolbarSearch(next);
      this.state$.next(next);
    }
  }

  private syncInputs(state: InvoiceListState): void {
    this.selectedLetter = state.selectedLetter;
    this.selectedField = state.selectedField;
    this.searchText = state.searchText;
    this.status = state.status;
    this.pageIndex = state.pageIndex;
    this.pageSize = state.pageSize;
  }

  private areStatesEqual(a: InvoiceListState, b: InvoiceListState): boolean {
    return (
      a.selectedLetter === b.selectedLetter &&
      a.selectedField === b.selectedField &&
      a.searchText === b.searchText &&
      a.status === b.status &&
      a.pageIndex === b.pageIndex &&
      a.pageSize === b.pageSize &&
      a.sortField === b.sortField &&
      a.sortDirection === b.sortDirection
    );
  }

  private createInitialVm(): InvoiceListViewModel {
    const state = this.state$.value;
    return {
      rows: [],
      total: 0,
      loading: true,
      state
    };
  }

  private syncToolbarSearch(state: InvoiceListState): void {
    this.toolbarSearch = this.createToolbarSearch(state);
  }

  private createToolbarSearch(state: InvoiceListState): InvoiceToolbarSearch {
    return {
      fieldList: { ...INVOICE_FIELD_LIST },
      field: (state.selectedField as InvoiceField) || 'name',
      value: state.selectedLetter ? state.selectedLetter : state.searchText ?? '',
      isLetterSearch: !!state.selectedLetter,
      records: state.status ?? 'all'
    };
  }

  private normalizeStatus(value: string | null | undefined): InvoiceStatusFilter {
    if (value === 'Paid' || value === 'Draft') {
      return value;
    }
    return 'all';
  }

}

interface InvoiceRow {
  id: number;
  invoiceNumber: string;
  clientName: string;
  subscriptionPlan: string;
  paymentMethod: string;
  paymentMethodId?: number;
  amount: number;
  issuedDate: Date | null;
  dueDate: Date | null;
  status: string;
  statusColor: string;
}

interface InvoiceListState {
  selectedLetter: string;
  selectedField: string;
  searchText: string;
  status: InvoiceStatusFilter;
  pageIndex: number;
  pageSize: number;
  sortField?: 'invoiceNumber' | 'clientName';
  sortDirection?: 'ASC' | 'DESC';
}

interface InvoiceListViewModel {
  rows: InvoiceRow[];
  total: number;
  loading: boolean;
  state: InvoiceListState;
}

interface InvoiceStoredSearch extends InvoiceSearchBase {
  selectedLetter?: string;
}

type StoredInvoiceSearch = (INzTableSearch & { search: InvoiceStoredSearch });

interface InvoiceSearchBase extends ISearch {
  field: string;
  value: string;
  records: string;
}
