import {
    ChangeDetectionStrategy,
    Component,
    Input,
    OnChanges,
    OnDestroy,
    OnInit,
    SimpleChanges,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { BehaviorSubject, Observable, Subject, of } from 'rxjs';
import {
    catchError,
    map,
    shareReplay,
    startWith,
    switchMap,
    takeUntil,
} from 'rxjs/operators';
import { PaymentService } from './payment.service';
import { Payment, PaymentSearch } from '../models/payment';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { ISearch, NzTableSearch } from '../utilities/nz-table.adapter';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

type PaymentToolbarField = 'name' | 'invoiceNumber';
type PaymentStatusFilter = 'all' | 'paid' | 'unpaid';

interface PaymentToolbarSearch extends ISearch {
    field: PaymentToolbarField;
    records: PaymentStatusFilter;
}

const PAYMENT_FIELD_LIST: Record<PaymentToolbarField, string> = {
    name: 'Name',
    invoiceNumber: 'Invoice Number',
};

@Component({
    selector: 'app-payment-list',
    templateUrl: './payment-list.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentListComponent implements OnInit, OnDestroy, OnChanges {
    selectedClientId: number | null = null;
    
    // Input properties from parent component
    @Input() searchText = '';
    @Input() selectedField: string = 'name';
    @Input() status: '' | 'Active' | 'Expired' = '';
    @Input() selectedLetter = '';
    @Input() pageIndex = 1;
    @Input() pageSize = 25;
    @Input() toolbarVisible = true;

    // Subscription management
    private destroy$ = new Subject<void>();
    private isInitialized = false;

    readonly statusRecordTypes = [
        { label: 'All', value: 'all' },
        { label: 'Paid', value: 'paid' },
        { label: 'Unpaid', value: 'unpaid' },
    ];
    
    toolbarSearch: PaymentToolbarSearch = {
        fieldList: { ...PAYMENT_FIELD_LIST },
        field: 'name',
        value: '',
        isLetterSearch: false,
        records: 'all',
    };

    private readonly refreshTrigger$ = new BehaviorSubject<void>(undefined);

    private readonly tableVm$ = this.refreshTrigger$.pipe(
        switchMap(() => {
            const search = new PaymentSearch();
            search.field = this.toolbarSearch.field;
            search.value = this.toolbarSearch.value;
            search.isLetterSearch = this.toolbarSearch.isLetterSearch;
            search.records = 'all'; // Always use 'all' for records, use paymentStatus for filtering
            (search as any).paymentStatus = this.toolbarSearch.records === 'all' ? undefined : this.toolbarSearch.records;

            const sortField = this.getSortField();
            const tableSearch = new NzTableSearch<PaymentSearch>(
                search,
                sortField ?? 'createdAt',
                this.getSortDirection()
            );
            tableSearch.pageIndex = this.pageIndex;
            tableSearch.pageSize = this.pageSize;

            return this.paymentService.getAll(tableSearch).pipe(
                map(tableData => ({
                    rows: this.transformPaymentsToRows(tableData.data),
                    total: tableData.total,
                    loading: false,
                })),
                startWith({
                    rows: [],
                    total: 0,
                    loading: true,
                }),
                catchError(() => of({ rows: [], total: 0, loading: false }))
            );
        }),
        shareReplay({ bufferSize: 1, refCount: true })
    );

    readonly vm$ = this.tableVm$.pipe(
        map(data => ({
            ...data,
            pageIndex: this.pageIndex,
            pageSize: this.pageSize,
            sortColumn: this.getSortColumn(),
            sortOrder: this.getSortOrder(),
        })),
        shareReplay({ bufferSize: 1, refCount: true })
    );

    constructor(
        private router: Router, 
        private route: ActivatedRoute,
        private paymentService: PaymentService,
        private notification: NzNotificationService,
        private authService: AuthService
    ) {}

    ngOnInit(): void {
        if (this.isInitialized) {
            return;
        }
        this.isInitialized = true;
        this.load();
    }


    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (!this.isInitialized || Object.keys(changes).some(key => changes[key].firstChange)) {
            return;
        }

        const shouldReload =
            (changes['pageIndex'] && !changes['pageIndex'].firstChange) ||
            (changes['pageSize'] && !changes['pageSize'].firstChange) ||
            (changes['searchText'] && !changes['searchText'].firstChange) ||
            (changes['selectedField'] && !changes['selectedField'].firstChange) ||
            (changes['selectedLetter'] && !changes['selectedLetter'].firstChange);

        if (shouldReload) {
            if (changes['pageSize'] && !changes['pageSize'].firstChange) {
                this.pageIndex = 1;
            }
            this.load();
        }
    }

    onAddClicked(): void {
        this.router.navigate(['../add'], { relativeTo: this.route });
    }

    onPageIndexChange(page: number): void {
        this.pageIndex = page;
        this.load();
    }

    onPageSizeChange(size: number): void {
        this.pageSize = size;
        this.pageIndex = 1;
        this.load();
    }

    onClientChange(clientId: number | null): void {
        this.selectedClientId = clientId;
        this.pageIndex = 1;
        this.load();
    }

    onResetClient(): void {
        this.selectedClientId = null;
        this.pageIndex = 1;
        this.load();
    }

    public load(): void {
        // Trigger reload by emitting to refresh trigger
        this.refreshTrigger$.next();
    }

    onToolbarSearch(search: ISearch): void {
        const rawValue = (search.value || '').trim();
        const field = (search.field as PaymentToolbarField) || 'name';
        const isLetter = !!search.isLetterSearch;
        const letter = isLetter ? rawValue : '';
        const text = isLetter ? '' : rawValue;
        const records = this.normalizePaymentStatus(search.records);

        this.pageIndex = 1;
        this.toolbarSearch = {
            fieldList: { ...PAYMENT_FIELD_LIST },
            field,
            value: letter || text,
            isLetterSearch: isLetter,
            records,
        };
        this.load();
    }

    onToolbarReset(): void {
        this.pageIndex = 1;
        this.selectedClientId = null;
        this.toolbarSearch = {
            fieldList: { ...PAYMENT_FIELD_LIST },
            field: 'name',
            value: '',
            isLetterSearch: false,
            records: 'all',
        };
        this.load();
    }

    onSortOrderChange(field: string, order: 'ascend' | 'descend' | null | string): void {
        // Store sort state for next load
        this.pageIndex = 1;
        this.load();
    }

    private normalizePaymentStatus(value: string | null | undefined): PaymentStatusFilter {
        if (value === 'paid' || value === 'unpaid') {
            return value;
        }
        return 'all';
    }

    private mapPaymentStatusToRecords(status: PaymentStatusFilter): 'active' | 'inactive' | 'all' {
        // Map payment status filter to records filter
        // 'paid' and 'unpaid' are handled in the query builder
        return 'all';
    }

    paymentStatusColor(status?: string): 'green' | 'orange' | 'gold' | 'blue' | 'default' {
        switch (status?.toLowerCase()) {
            case 'paid': return 'green';
            case 'unpaid': return 'orange';
            case 'overdue': return 'orange';
            default: return 'gold';
        }
    }

    statusColor(status?: string): 'green' | 'orange' | 'gold' | 'blue' | 'default' {
        return this.paymentStatusColor(status);
    }

    trackById(index: number, item: PaymentRow): number {
        return item.id;
    }

    viewInvoice(invoiceId: number): void {
        this.router.navigate(['/ic-group/subscriptions/invoice/view', invoiceId]);
    }

    /**
     * Check if user can view payments
     * Allows AccountTypeId: 1 (ICGroup/Admin), 2 (Client), 3 (District), 4 (School)
     * @returns true if user is ICGroup, Client, District, or School
     */
    canView(): boolean {
        const accountTypeId = this.authService.getAccountTypeId();
        return accountTypeId === AccountTypeId.ICGroup ||
               accountTypeId === AccountTypeId.Client 
    }

    viewPayment(paymentId: number): void {
        const accountTypeId = this.authService.getAccountTypeId();

        if (accountTypeId === AccountTypeId.Client) {
            // For clients, use query params to show payment view within the subscription list layout
            const currentRoute = this.router.url.split('?')[0];
            const queryParams = { ...this.route?.snapshot?.queryParams, paymentId: paymentId };
            this.router.navigate([currentRoute], { queryParams, replaceUrl: false });
        } else if (accountTypeId === AccountTypeId.District || accountTypeId === AccountTypeId.School) {
            // School portal route (similar structure to client)
            const accountId = this.authService.getAccountId();
            const parentAccountId = this.authService.getParentAccountId();
            const route = ['/school-portal', parentAccountId, 'schools', accountId, 'subscription', 'payment', 'view', paymentId];
            this.router.navigate(route, { relativeTo: this.route });
        } else {
            // Admin/ICGroup route: /ic-group/subscriptions/payment/view/:paymentId
            const route = ['/ic-group/subscriptions/payment/view', paymentId];
            this.router.navigate(route, { relativeTo: this.route });
        }
    }

    private transformPaymentsToRows(payments: Payment[]): PaymentRow[] {
        return payments.map(payment => ({
            id: payment.id,
            invoiceId: payment.invoiceId,
            invoiceNumber: payment.invoice?.invoiceNumber || `INV-${payment.invoiceId}`,
            paymentDate: payment.createdAt ? new Date(payment.createdAt) : new Date(),
            amount: payment.amount,
            currency: 'USD',
            paymentMethod: payment.paymentMethod?.name || 'Unknown',
            status: payment.status,
            statusColor: this.paymentStatusColor(payment.status),
            accountName: payment.account?.name || `Account ${payment.accountId}`,
            accountId: payment.accountId,
            paymentUrl: payment.paymentUrl,
        }));
    }

    private getSortField(): string | null {
        // Return current sort field if any
        return null;
    }

    private getSortDirection(): 'ASC' | 'DESC' {
        return 'DESC';
    }

    private getSortColumn(): string | null {
        return null;
    }

    private getSortOrder(): 'ascend' | 'descend' | null {
        return null;
    }
}

interface PaymentRow {
    id: number;
    invoiceId: number;
    invoiceNumber: string;
    paymentDate: Date;
    amount: number;
    currency: string;
    paymentMethod?: string;
    status?: string;
    statusColor: string;
    accountName?: string;
    accountId?: number;
    paymentUrl?: string | null;
}
