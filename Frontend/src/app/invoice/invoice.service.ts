import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { map, Observable, Subject, takeUntil } from 'rxjs';
import { environment } from '../../environments/environment';
import { SubscriptionModel } from '../models/subscription.model';
import * as urls from '../utilities/urls';

export interface InvoiceApiData {
  id: number;
  invoiceNumber: string;
  accountId: number;
  subscriptionId: number;
  paymentMethodId?: number;
  amount: number;
  issuedDate?: Date;
  invoiceDate?: Date; // Alternative field name from backend
  dueDate?: Date;
  status: 'Draft' | 'Sent' | 'Pending' | 'Paid' | 'Overdue' | 'Cancelled';
  notes?: string;
  paidDate?: Date;
  contractPdf?: string;
  createdBy?: number;
  updatedBy?: number;
  createdAt?: Date;
  updatedAt?: Date;
  account?: { name?: string } | any;
  subscription?: { plan?: { name?: string }, quantity?: number } | any;
  paymentMethod?: { id?: number; name?: string } | any;
}

export interface InvoiceFilters {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}

@Injectable({
  providedIn: 'root'
})
export class InvoiceService implements OnDestroy {
  private apiUrl = `${environment.baseUrl}/invoice`;
  private readonly destroy$ = new Subject<void>();
  private readonly invoiceUpdateSubject$ = new Subject<InvoiceApiData>();

  constructor(
    private http: HttpClient
  ) {
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }


  /**
   * Observable for real-time invoice updates
   */
  get invoiceUpdates$(): Observable<InvoiceApiData> {
    return this.invoiceUpdateSubject$.asObservable();
  }


  getInvoices(filters: InvoiceFilters = {}): Observable<{data: InvoiceApiData[], total: number}> {
    const params = new URLSearchParams();
    
    if (filters.search) params.append('search', filters.search);
    if (filters.status) params.append('status', filters.status);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());

    return this.http.get<{data: InvoiceApiData[], total: number}>(`${this.apiUrl}?${params.toString()}`);
  }

  getMany(params?: Record<string, any>): Observable<{ data: InvoiceApiData[]; count?: number } | InvoiceApiData[]> {
    let httpParams = new HttpParams();
        if (params) {
        Object.keys(params).forEach(key => {
            const value = (params as any)[key];
            if (value === undefined || value === null || value === '') return;
            if (Array.isArray(value)) {
                value.forEach((v) => { httpParams = httpParams.append(key, String(v)); });
            } else {
                httpParams = httpParams.set(key, String(value));
            }
        });
    }
    return this.http.get<InvoiceApiData[] | { data: InvoiceApiData[]; count?: number }>(this.apiUrl, { 
      params: httpParams
    });
}

  getOne(id: number): Observable<InvoiceApiData> {
    return this.http.get<InvoiceApiData>(`${this.apiUrl}/${id}`);
  }

  getInvoice(id: number, bypassCache: boolean = false): Observable<InvoiceApiData> {
    let httpParams = new HttpParams();
    if (bypassCache) {
      // Add cache-busting for critical operations like payment status checks
      httpParams = httpParams.set('_', Date.now().toString());
    }
    return this.http.get<InvoiceApiData>(`${this.apiUrl}/${id}`, {
      params: httpParams
    });
  }

  createInvoice(invoice: Omit<InvoiceApiData, 'id' | 'createdAt' | 'updatedAt'>): Observable<InvoiceApiData> {
    return this.http.post<InvoiceApiData>(this.apiUrl, invoice);
  }

  updateInvoice(id: number, invoice: Partial<InvoiceApiData>): Observable<InvoiceApiData> {
    return this.http.put<InvoiceApiData>(`${this.apiUrl}/${id}`, invoice);
  }

  deleteInvoice(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  createFromSubscription(subscriptionId: number, additionalData?: Partial<InvoiceApiData> & { sendEmail?: boolean }): Observable<InvoiceApiData> {
    // Use the new from-account endpoint that handles customer creation and email sending
    const accountId = additionalData?.accountId;
    if (!accountId) {
      throw new Error('Account ID is required to create invoice');
    }

    const payload: any = {
      accountId: accountId,
      subscriptionId: subscriptionId,
    };

    // Map additional data to the new DTO format
    if (additionalData?.amount) {
      payload.amount = additionalData.amount;
    }
    if (additionalData?.issuedDate) {
      const date = additionalData.issuedDate;
      payload.invoiceDate = date instanceof Date ? date.toISOString().split('T')[0] : date;
    }
    if (additionalData?.dueDate) {
      const date = additionalData.dueDate;
      payload.dueDate = date instanceof Date ? date.toISOString().split('T')[0] : date;
    }
    if (additionalData?.status) {
      payload.status = additionalData.status;
    }
    // sendEmail is not part of InvoiceApiData, but we allow it as an optional property
    if ((additionalData as any)?.sendEmail !== undefined) {
      payload.sendEmail = (additionalData as any).sendEmail;
    }

    return this.http.post<InvoiceApiData>(`${this.apiUrl}/from-account`, payload);
  }

  markAsPaid(id: number): Observable<InvoiceApiData> {
    return this.http.patch<InvoiceApiData>(`${this.apiUrl}/${id}/mark-paid`, {});
  }

  markAsSent(id: number): Observable<InvoiceApiData> {
    return this.http.patch<InvoiceApiData>(`${this.apiUrl}/${id}/mark-sent`, {});
  }

  getOverdueInvoices(): Observable<InvoiceApiData[]> {
    return this.http.get<InvoiceApiData[]>(`${this.apiUrl}/overdue`);
  }

  getInvoicesByAccount(accountId: number): Observable<InvoiceApiData[]> {
    return this.http.get<InvoiceApiData[]>(`${this.apiUrl}/account/${accountId}`);
  }

  /**
   * Get invoices by account ID using the account service endpoint
   * Backend endpoint: GET /account/:accountId/invoices
   * @param accountId Account ID
   * @returns Invoices for the account
   */
  getInvoicesByAccountId(accountId: number): Observable<{ accountId: number; invoices: InvoiceApiData[]; totalInvoices: number }> {
    // Use the account endpoint: /account/:accountId/invoices
    return this.http.get<{ accountId: number; invoices: InvoiceApiData[]; totalInvoices?: number }>(
      `${urls.AccountUrls.base}/${accountId}/invoices`
    ).pipe(
      map((response) => {
        return {
          accountId: response.accountId,
          invoices: response.invoices as InvoiceApiData[],
          totalInvoices: response.totalInvoices || 0
        };
      })
    );
  }

  createPaymentIntent(id: number): Observable<{clientSecret: string, paymentIntentId: string}> {
    return this.http.post<{clientSecret: string, paymentIntentId: string}>(`${this.apiUrl}/${id}/create-payment-intent`, {});
  }

  createCheckoutSession(
    id: number,
    successUrl: string,
    cancelUrl: string,
    paymentMethod?: 'card' | 'ach' | 'both'
  ): Observable<{id?: string, sessionId?: string, url: string}> {
    return this.http.post<{id?: string, sessionId?: string, url: string}>(`${this.apiUrl}/${id}/create-checkout-session`, {
      successUrl,
      cancelUrl,
      paymentMethod
    });
  }

  createCheckPayment(invoiceId: number, accountId: number, confirmationId?: string, notes?: string): Observable<{sessionId: string, success: boolean, message: string}> {
    return this.http.post<{sessionId: string, success: boolean, message: string}>(`${this.apiUrl}/${invoiceId}/create-check-payment`, {
      accountId,
      confirmationId,
      notes
    });
  }

  getPaymentMethods(): Observable<{id: number, name: string}[]> {
    return this.http.get<{id: number, name: string}[]>(`${this.apiUrl}/payment-methods`);
  }

  getInvoiceStats(): Observable<{
    total: number;
    draft: number;
    sent: number;
    pending: number;
    paid: number;
    overdue: number;
    cancelled: number;
    totalAmount: number;
    paidAmount: number;
    pendingAmount: number;
  }> {
    return this.http.get<{
      total: number;
      draft: number;
      sent: number;
      pending: number;
      paid: number;
      overdue: number;
      cancelled: number;
      totalAmount: number;
      paidAmount: number;
      pendingAmount: number;
    }>(`${this.apiUrl}/stats`);
  }
  getPlans(params?: Record<string, any>): Observable<{ data: any[]; count?: number } | any[]> {
    return this.http.get<any[] | { data: any[]; count?: number }>(`${this.apiUrl}/plans`, { params: params as any });
  }

  /**
   * Send payment email to billing contact for an invoice
   * Creates Stripe Checkout Session and sends email with payment link
   */
  sendPaymentEmail(invoiceId: number): Observable<{ success: boolean; message: string; paymentUrl?: string }> {
    return this.http.post<{ success: boolean; message: string; paymentUrl?: string }>(
      `${this.apiUrl}/${invoiceId}/send-payment-email`,
      {}
    );
  }

  /**
   * Sync invoice status with Bill.com
   * Backend endpoint: PUT /payment/update-status/:invoiceId
   * This syncs the invoice and payment status from Bill.com
   * @param invoiceId Invoice ID to sync
   * @returns Updated payment and invoice status information
   */
  syncInvoiceStatus(invoiceId: number): Observable<{
    payment: any;
    invoiceUpdated: boolean;
    paymentUpdated: boolean;
    billComInvoiceStatus: string;
  }> {
    // Use the payment service endpoint for syncing
    return this.http.put<{
      payment: any;
      invoiceUpdated: boolean;
      paymentUpdated: boolean;
      billComInvoiceStatus: string;
    }>(
      `${urls.PaymentUrls.base}/update-status/${invoiceId}`,
      {} // Empty body - invoiceId is in URL path
    );
  }
}
