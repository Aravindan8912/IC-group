import { Injectable } from '@angular/core';
import { InvoiceService } from '../../invoice/invoice.service';

@Injectable({ providedIn: 'root' })
export class StripeClientService {
  constructor(private invoiceService: InvoiceService) {}

  async redirectToCheckout(invoiceId: number, successUrl: string, cancelUrl: string): Promise<void> {
    const session = await this.invoiceService.createCheckoutSession(invoiceId, successUrl, cancelUrl).toPromise();
    if (session?.url) {
      window.location.href = session.url;
      return;
    }
    if (session?.id) {
      // Fallback: if only sessionId is provided, rely on browser redirect to Stripe Checkout URL shape
      window.location.href = `https://checkout.stripe.com/c/session/${session.id}`;
      return;
    }
    throw new Error('Failed to create checkout session');
  }
}


