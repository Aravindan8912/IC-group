import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, ViewChild, computed, signal } from '@angular/core';
import { trigger, transition, style, animate } from '@angular/animations';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { NzTableData, NzTableSearch, INzTableSearch, ISearch } from '../utilities/nz-table.adapter';
import { Store } from '@ngxs/store';
import { AddSearchState } from '../shared/states/search.state';
import { SubscriptionService } from './subscription.service';
import { SubscriptionModel, SubscriptionSearch } from '../models/subscription.model';
import { InvoiceListComponent } from '../invoice/invoice-list.component';
import { PaymentListComponent } from '../payment/payment-list.component';
import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, filter } from 'rxjs/operators';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    templateUrl: './subscription-list.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
    animations: [
        trigger('fadeSlide', [
            transition(':enter', [
                style({ opacity: 0, transform: 'translateY(8px)' }),
                animate('200ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
            ]),
            transition(':leave', [
                animate('150ms ease-in', style({ opacity: 0, transform: 'translateY(-8px)' })),
            ]),
        ]),
    ],
})
export class SubscriptionListComponent implements OnInit {
    private static readonly SEARCH_STATE_KEY = 'SubscriptionList';

    @ViewChild(InvoiceListComponent, { static: false }) invoiceListComponent!: InvoiceListComponent;
    @ViewChild(PaymentListComponent, { static: false }) paymentListComponent!: PaymentListComponent;

    private readonly destroyRef = inject(DestroyRef);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly store = inject(Store);
    private readonly subscriptionService = inject(SubscriptionService);
    private readonly authService = inject(AuthService);

    readonly activeTab = signal<'subscription' | 'invoices' | 'payment'>('subscription');
    readonly activeTabIndex = computed(() => {
        const tab = this.activeTab();
        if (tab === 'invoices') {
            return 1;
        }
        if (tab === 'payment') {
            return 2;
        }
        return 0;
    });
    readonly primaryButtonLabel = computed(() => {
        const tab = this.activeTab();
        switch (tab) {
            case 'invoices':
                return 'Add Invoice';
            case 'payment':
                return 'Create Payment';
            default:
                return 'Add Subscription';
        }
    });
    readonly isClient = computed(() => {
        return this.authService.getAccountTypeId() === AccountTypeId.Client;
    });
    readonly loading = signal<boolean>(false);
    readonly tableData = signal(new NzTableData<SubscriptionModel>());
    readonly viewingInvoiceId = signal<number | null>(null);
    readonly viewingPaymentId = signal<number | null>(null);

    tableSearch: NzTableSearch<SubscriptionSearch>;

    readonly subscriptionRecordTypes = [
        { label: 'All', value: 'all' },
        { label: 'Active', value: 'Active' },
        { label: 'Expired', value: 'Expired' },
    ];
    readonly invoiceRecordTypes = [
        { label: 'All', value: 'all' },
        { label: 'Paid', value: 'Paid' },
        { label: 'Draft', value: 'Draft' },
    ];
    readonly paymentRecordTypes = [
        { label: 'All', value: 'all' },
        { label: 'Paid', value: 'paid' },
        { label: 'Unpaid', value: 'unpaid' },
    ];

    constructor() {
        this.tableSearch = this.restoreTableState();
    }

    ngOnInit(): void {
        this.route.queryParamMap
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((params: ParamMap) => {
                const tab = params.get('tab');
                if (tab === 'subscription' || tab === 'invoices' || tab === 'payment') {
                    this.activeTab.set(tab);
                } else if (this.isClient() && !tab) {
                    // Default to invoices for clients if no tab specified
                    this.activeTab.set('invoices');
                }
                
                // Check for invoice view query param
                const invoiceId = params.get('invoiceId');
                if (invoiceId) {
                    this.viewingInvoiceId.set(Number(invoiceId));
                    if (this.isClient()) {
                        this.activeTab.set('invoices');
                    }
                } else {
                    this.viewingInvoiceId.set(null);
                }
                
                // Check for payment view query param
                const paymentId = params.get('paymentId');
                if (paymentId) {
                    this.viewingPaymentId.set(Number(paymentId));
                    if (this.isClient()) {
                        this.activeTab.set('payment');
                    }
                } else {
                    this.viewingPaymentId.set(null);
                }
            });
        if (!this.isClient()) {
            this.refresh();
        }

    }

    get currentSearch(): ISearch {
        const activeTab = this.activeTab();
        if (activeTab === 'invoices') {
            if (this.invoiceListComponent) {
                return this.invoiceListComponent.toolbarSearch;
            }
            return {
                fieldList: { name: 'Name', plan: 'Plan', invoiceNumber: 'Invoice Number' },
                field: 'name',
                value: '',
                isLetterSearch: false,
                records: 'all',
            };
        }

        if (activeTab === 'payment') {
            if (this.paymentListComponent) {
                return this.paymentListComponent.toolbarSearch;
            }
            return {
                fieldList: { name: 'Name', invoiceNumber: 'Invoice Number' },
                field: 'name',
                value: '',
                isLetterSearch: false,
                records: 'all',
            };
        }

        // For subscription tab, return the search with proper fieldList
        return {
            ...this.tableSearch.search,
            fieldList: this.tableSearch.search.fieldList || { name: 'Name', plan: 'Plan' }
        };
    }

    get toolbarRecordTypes(): { label: string; value: string }[] {
        const activeTab = this.activeTab();
        if (activeTab === 'invoices') {
            return this.invoiceRecordTypes;
        }
        if (activeTab === 'payment') {
            return this.paymentRecordTypes;
        }
        return this.subscriptionRecordTypes;
    }

    onCreateClicked(): void {
        this.router.navigate(['/ic-group/subscriptions/add']);
    }

    onSearchClicked(search?: ISearch): void {
        const activeTab = this.activeTab();
        // Use the search from toolbar if provided, otherwise use currentSearch
        const searchToUse = search || this.currentSearch;

        if (activeTab === 'subscription') {
            const normalizedStatus = this.normalizeStatusSelection(searchToUse.records);
            this.tableSearch.search.field = searchToUse.field as 'name' | 'plan';
            this.tableSearch.search.value = searchToUse.value || '';
            this.tableSearch.search.records = normalizedStatus;
            this.tableSearch.search.statusFilter = normalizedStatus;
            this.tableSearch.search.isLetterSearch = searchToUse.isLetterSearch;
            this.refresh();
            return;
        }

        if (activeTab === 'invoices' && this.invoiceListComponent) {
            this.invoiceListComponent.onToolbarSearch({ ...searchToUse });
            return;
        }

        if (activeTab === 'payment' && this.paymentListComponent) {
            this.paymentListComponent.onToolbarSearch({ ...searchToUse });
        }
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }

        this.loading.set(true);
        const normalizedStatus = this.normalizeStatusSelection(this.tableSearch.search.records);
        this.tableSearch.search.records = normalizedStatus;
        this.tableSearch.search.statusFilter = normalizedStatus;
        this.subscriptionService
            .getAll(this.tableSearch)
            .pipe(finalize(() => this.loading.set(false)))
            .subscribe({
                next: tableData => {
                    this.tableData.set(tableData);
                    this.store.dispatch(new AddSearchState(SubscriptionListComponent.SEARCH_STATE_KEY, this.cloneTableSearch()));
                },
                error: () => {
                    this.tableData.set(new NzTableData<SubscriptionModel>());
                },
            });
    }

    onSortOrderChange(sortField: string, sortOrder: string | null): void {
        if (this.activeTab() !== 'subscription') {
            return;
        }
        this.tableSearch.setSort(sortField, sortOrder);
        this.refresh();
    }

    onResetClicked(): void {
        const activeTab = this.activeTab();

        if (activeTab === 'subscription') {
            this.resetTableState();
            // Update toolbar search state
            this.tableSearch.search = this.createDefaultTableSearch().search;
            return;
        }

        if (activeTab === 'invoices' && this.invoiceListComponent) {
            this.invoiceListComponent.onToolbarReset();
            return;
        }

        if (activeTab === 'payment' && this.paymentListComponent) {
            this.paymentListComponent.onToolbarReset();
        }
    }

    /**
     * Handle toolbar search event (same pattern as invoice/payment lists)
     * This is called directly from toolbar component
     */
    onToolbarSearch(search: ISearch): void {
        this.onSearchClicked(search);
    }

    /**
     * Handle toolbar reset event (same pattern as invoice/payment lists)
     * This is called directly from toolbar component
     */
    onToolbarReset(): void {
        this.onResetClicked();
    }

    onTabChange(index: number): void {
        const nextTab = index === 0 ? 'subscription' : index === 1 ? 'invoices' : 'payment';
        this.activeTab.set(nextTab);
        const queryParams = { ...this.route.snapshot.queryParams, tab: nextTab };
        this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
    }

    onButtonClick(tab: 'invoices' | 'payment'): void {
        this.activeTab.set(tab);
        // Clear view params when switching tabs
        const queryParams: any = { ...this.route.snapshot.queryParams, tab: tab };
        delete queryParams.invoiceId;
        delete queryParams.paymentId;
        this.viewingInvoiceId.set(null);
        this.viewingPaymentId.set(null);
        this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
    }
    
    onCloseInvoiceView(): void {
        this.viewingInvoiceId.set(null);
        const queryParams: any = { ...this.route.snapshot.queryParams };
        delete queryParams.invoiceId;
        this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
    }
    
    onClosePaymentView(): void {
        this.viewingPaymentId.set(null);
        const queryParams: any = { ...this.route.snapshot.queryParams };
        delete queryParams.paymentId;
        this.router.navigate([], { relativeTo: this.route, queryParams, replaceUrl: true });
    }

    onPrimaryButtonClick(): void {
        const activeTab = this.activeTab();
        if (activeTab === 'subscription') {
            this.onCreateClicked();
        } else if (activeTab === 'invoices') {
            this.navigateToAddInvoice();
        } else {
            this.navigateToAddPayment();
        }
    }

    onPageIndexChange(index: number): void {
        this.tableSearch.pageIndex = index;
        this.refresh(false);
    }

    onPageSizeChange(size: number): void {
        this.tableSearch.pageSize = size;
        this.refresh();
    }

    navigateToAddInvoice(selected?: SubscriptionModel): void {
        const accountId = selected?.accountId ?? selected?.account?.id;
        const subscriptionId = selected?.id;
        this.router.navigate(['/ic-group/subscriptions/invoice/add'], { queryParams: { accountId, subscriptionId } });
    }

    goToAddInvoice(selected: SubscriptionModel): void {
        this.navigateToAddInvoice(selected);
    }

    navigateToAddPayment(): void {
        this.router.navigate(['/ic-group/subscriptions/payment/add']);
    }

    onViewClicked(subscription: SubscriptionModel): void {
        if (!subscription?.id) return;
        this.router.navigate(['/ic-group/subscriptions', subscription.id, 'view']);
    }

    trackBySubscriptionId(index: number, item: SubscriptionModel): number {
        return item.id || index;
    }

    statusColor(status: string | undefined): string {
        switch (status) {
            case 'Active':
            case 'active':
                return 'green';
            case 'Suspended':
                return 'orange';
            case 'Cancelled':
                return 'default';
            case 'Trial':
                return 'blue';
            default:
                return 'default';
        }

    }

    private resetTableState(): void {
        this.tableSearch = this.createDefaultTableSearch();
        this.refresh();
    }

    private restoreTableState(): NzTableSearch<SubscriptionSearch> {
        const stored = this.store.selectSnapshot<INzTableSearch | undefined>(state => {
            return state.searches.storedSearches[SubscriptionListComponent.SEARCH_STATE_KEY] as INzTableSearch | undefined;
        });

        if (!stored) {
            return this.createDefaultTableSearch();
        }

        const restored = new NzTableSearch<SubscriptionSearch>(
            new SubscriptionSearch(),
            stored.sortField ?? 'name',
            stored.sortDirection ?? 'ASC',
            stored.pageSize ?? 25
        );
        restored.pageIndex = stored.pageIndex ?? 1;
        if (stored.search) {
            restored.search = Object.assign(new SubscriptionSearch(), stored.search);
            const normalizedStatus = this.normalizeStatusSelection(restored.search.records);
            restored.search.records = normalizedStatus;
            restored.search.statusFilter = normalizedStatus;
        }
        return restored;
    }

    private createDefaultTableSearch(): NzTableSearch<SubscriptionSearch> {
        return new NzTableSearch<SubscriptionSearch>(new SubscriptionSearch(), 'name');
    }

    private cloneTableSearch(): NzTableSearch<SubscriptionSearch> {
        const searchClone = Object.assign(new SubscriptionSearch(), this.tableSearch.search);
        const normalizedStatus = this.normalizeStatusSelection(searchClone.records);
        searchClone.records = normalizedStatus;
        searchClone.statusFilter = normalizedStatus;
        const cloned = new NzTableSearch<SubscriptionSearch>(
            searchClone,
            this.tableSearch.sortField,
            this.tableSearch.sortDirection,
            this.tableSearch.pageSize
        );
        cloned.pageIndex = this.tableSearch.pageIndex;
        return cloned;
    }

    private normalizeStatusSelection(value: string | null | undefined): 'Active' | 'Expired' | 'all' {
        const normalized = (value ?? 'all').toLowerCase();
        if (normalized === 'active') {
            return 'Active';
        }
        if (normalized === 'expired') {
            return 'Expired';
        }
        return 'all';
    }


}

