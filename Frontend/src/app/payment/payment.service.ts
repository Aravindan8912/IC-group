import { HttpClient } from '@angular/common/http';
import { Injectable, OnDestroy } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { map, Observable, Subject, takeUntil } from 'rxjs';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Payment, PaymentSearch, UpdatePaymentStatusResponse } from '../models/payment';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Injectable({
    providedIn: 'root',
})
export class PaymentService extends BaseCrudHttpService<PaymentSearch, Payment> implements OnDestroy {
    private readonly destroy$ = new Subject<void>();
    private readonly paymentUpdateSubject$ = new Subject<Payment>();

    constructor(
        private httpClient: HttpClient,
        private authService: AuthService
    ) {
        super(httpClient, urls.PaymentUrls.base);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }


    /**
     * Observable for real-time payment updates
     */
    get paymentUpdates$(): Observable<Payment> {
        return this.paymentUpdateSubject$.asObservable();
    }


    transformFn: (value: unknown) => Payment = (value: unknown) => {
        return value as Payment;
    };

    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<PaymentSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<PaymentSearch>
    ) => {
        // Add joins for related entities
        qb.setJoin([
            { field: 'account' },
            { field: 'invoice' },
            { field: 'paymentMethod' },
        ]);

        // Filter by accountId for client users only
        // Admin users (ICGroup) can see all payments
        const accountTypeId = this.authService.getAccountTypeId();
        if (accountTypeId === AccountTypeId.Client) {
            const accountId = this.authService.getAccountId();
            if (accountId > 0) {
                qb.setFilter({
                    field: 'accountId',
                    operator: CondOperator.EQUALS,
                    value: accountId,
                });
            }
        }

        // Search by account name
        // Backend uses aliases: 'a' for account, 'i' for invoice
        if (tableSearch.search.field === 'name' && Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: 'a.name',
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }

        // Search by invoice number
        if (tableSearch.search.field === 'invoiceNumber' && Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: 'i.invoiceNumber',
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }

        // Filter by payment status
        const paymentStatus = (tableSearch.search as any).paymentStatus;
        if (paymentStatus === 'paid') {
            qb.setFilter({
                field: 'status',
                operator: CondOperator.EQUALS,
                value: 'paid',
            });
        } else if (paymentStatus === 'unpaid') {
            qb.setFilter({
                field: 'status',
                operator: CondOperator.IN,
                value: ['unpaid', 'overdue'],
            });
        } else if (paymentStatus === 'overdue') {
            qb.setFilter({
                field: 'status',
                operator: CondOperator.EQUALS,
                value: 'overdue',
            });
        }

        return qb;
    };

    /**
     * Get payment by ID with relations
     * Backend endpoint: GET /payment/:id
     */
    getPayment(id: number): Observable<Payment> {
        // Call GET /payment/:id - backend should return payment with relations
        return this.httpClient
            .get<Payment>(`${urls.PaymentUrls.base}/${id}`)
            .pipe(map(payment => this.transformFn(payment)));
    }

    /**
     * Get or create Bill.com payment URL for an invoice
     * Backend endpoint: GET /payment/billcom-payment-url/:invoiceId
     * @param invoiceId The invoice ID
     * @returns Payment URL and payment ID
     */
    getBillComPaymentUrl(invoiceId: number): Observable<{ paymentUrl: string; paymentId: number }> {
        return this.httpClient.get<{ paymentUrl: string; paymentId: number }>(
            `${urls.PaymentUrls.base}/billcom-payment-url/${invoiceId}`
        );
    }

    /**
     * Get payment status by payment ID or invoice ID
     * Backend endpoint: GET /payment/status?paymentId=X or ?invoiceId=Y
     * @param paymentId Optional payment ID
     * @param invoiceId Optional invoice ID
     * @returns Payment status information
     */
    getPaymentStatus(paymentId?: number, invoiceId?: number): Observable<Payment> {
        const params: any = {};
        if (paymentId) {
            params.paymentId = paymentId.toString();
        }
        if (invoiceId) {
            params.invoiceId = invoiceId.toString();
        }
        return this.httpClient.get<Payment>(
            `${urls.PaymentUrls.base}/status`,
            { params }
        ).pipe(map(payment => this.transformFn(payment)));
    }

    /**
     * Update payment and invoice status from Bill.com
     * Backend endpoint: PUT /payment/update-status/:invoiceId
     * Called when page reloads to sync latest status
     * @param invoiceId Invoice ID to update
     * @returns Updated payment with latest status from Bill.com
     */
    updatePaymentStatusFromBillCom(invoiceId: number): Observable<UpdatePaymentStatusResponse> {
        return this.httpClient.put<UpdatePaymentStatusResponse>(
            `${urls.PaymentUrls.base}/update-status/${invoiceId}`,
            {} // Empty body - invoiceId is in URL path
        );
    }

    /**
     * Sync invoice status with Bill.com
     * Backend endpoint: PUT /payment/update-status/:invoiceId
     * This is the sync endpoint called immediately on payment success page load
     * @param invoiceId Invoice ID to sync
     * @returns Updated payment with latest status from Bill.com
     */
    syncInvoiceStatus(invoiceId: number): Observable<UpdatePaymentStatusResponse> {
        return this.httpClient.put<UpdatePaymentStatusResponse>(
            `${urls.PaymentUrls.base}/update-status/${invoiceId}`,
            {} // Empty body - invoiceId is in URL path
        );
    }

    /**
     * Get invoice payment status
     * Backend endpoint: GET /payment/status?invoiceId=X
     * Used for polling payment status
     * @param invoiceId Invoice ID
     * @returns Payment status information
     */
    getInvoiceStatus(invoiceId: number): Observable<Payment> {
        return this.httpClient.get<Payment>(
            `${urls.PaymentUrls.base}/status`,
            { params: { invoiceId: invoiceId.toString() } }
        ).pipe(map(payment => this.transformFn(payment)));
    }

    getPaymentsByAccountId(accountId: number): Observable<Payment[]> {
        return this.httpClient.get<Payment[]>(
            `${urls.PaymentUrls.base}/account/${accountId}/payments`
        );
    }

    /**
     * Create payment checkout and mark invoice/payment status.
     * Backend endpoint: POST /payment/checkout
     * 
     * @param invoiceId Invoice ID
     * @param paymentMethodId Payment method ID (1=ACH, 2=Credit Card, 3=CHECK)
     */
    createPaymentCheckout(invoiceId: number, paymentMethodId: number): Observable<{
        success: boolean;
        message: string;
        invoice: any;
        payment: Payment;
    }> {
        const url = `${urls.PaymentUrls.base}/checkout`;
        return this.httpClient.post<{
            success: boolean;
            message: string;
            invoice: any;
            payment: Payment;
        }>(url, { invoiceId, paymentMethodId });
    }

    /**
     * Mark CHECK payment as paid (manual payment completion)
     * Backend endpoint: POST /payment/:paymentId/mark-paid
     * 
     * @param paymentId Payment ID
     */
    markCheckPaymentAsPaid(paymentId: number): Observable<{
        payment: Payment;
        invoice: any;
        message: string;
    }> {
        const url = `${urls.PaymentUrls.base}/${paymentId}/mark-paid`;
        return this.httpClient.post<{
            payment: Payment;
            invoice: any;
            message: string;
        }>(url, {});
    }
}
