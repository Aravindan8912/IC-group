import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ConfirmSessionResponse {
  success: boolean;
  message: string;
  checkoutSession?: {
    id: number;
    sessionId: string;
    paymentStatus?: string;
    status?: string;
  };
  invoiceStatus?: string;
  data?: any;
}

@Injectable({
  providedIn: 'root'
})
export class StripeConfirmationService {
  private apiUrl = `${environment.baseUrl}/stripe`;

  constructor(private http: HttpClient) {}

  /**
   * Confirm a Stripe checkout session by retrieving its latest state
   * @param sessionId The Stripe checkout session ID
   * @returns Observable with the confirmation response
   */
  confirmSession(sessionId: string): Observable<ConfirmSessionResponse> {
    return this.http.post<ConfirmSessionResponse>(`${this.apiUrl}/confirm-session`, {
      sessionId
    });
  }

  /**
   * Check if payment was successful based on the confirmation response
   * @param res The confirmation response from the backend
   * @returns true if payment was successful, false otherwise
   */
  isPaymentSuccessful(res: ConfirmSessionResponse): boolean {
    return res?.invoiceStatus === 'PAID' || res?.checkoutSession?.paymentStatus === 'paid';
  }

  /**
   * Determine if the payment is still processing (e.g., ACH)
   */
  isPaymentProcessing(res: ConfirmSessionResponse): boolean {
    const status = res?.checkoutSession?.paymentStatus ?? res?.checkoutSession?.status ?? res?.invoiceStatus;
    if (!status || typeof status !== 'string') {
      return false;
    }

    const normalized = status.toLowerCase();
    return normalized === 'processing' || normalized === 'pending';
  }

  /**
   * Determine if the payment method is ACH / bank transfer
   */
  isACHPayment(res: ConfirmSessionResponse): boolean {
    const checkoutSession: any = res?.checkoutSession ?? res?.data;
    if (!checkoutSession) {
      return false;
    }

    const possibleValues: string[] = [];

    const pushValue = (value?: unknown) => {
      if (typeof value === 'string') {
        possibleValues.push(value.toLowerCase());
      } else if (Array.isArray(value)) {
        value.forEach(pushValue);
      }
    };

    pushValue(checkoutSession.paymentMethod);
    pushValue(checkoutSession.paymentMethodType);
    pushValue(checkoutSession.paymentMethodTypes);
    pushValue(checkoutSession.payment_method);
    pushValue(checkoutSession.payment_method_type);
    pushValue(checkoutSession.payment_method_types);

    return possibleValues.some(method =>
      ['ach', 'ach_credit_transfer', 'ach_debit', 'us_bank_account', 'bank_transfer'].includes(method)
    );
  }
}
