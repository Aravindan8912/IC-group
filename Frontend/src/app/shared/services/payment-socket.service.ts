import { Injectable, OnDestroy } from '@angular/core';
import { Observable, Subject, BehaviorSubject, throwError } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../auth/auth.service';

/**
 * Payment Socket Service
 * 
 * Real-time Socket.IO service for invoice and payment status updates.
 * 
 * Features:
 * - Automatic connection management
 * - JWT authentication
 * - Reconnection handling
 * - Event subscriptions (invoice, payment, account)
 * - Connection state monitoring
 * 
 * Usage:
 * ```typescript
 * // Subscribe to invoice updates
 * this.paymentSocket.subscribeToInvoice(123).subscribe(update => {
 *   console.log('Invoice updated:', update);
 * });
 * 
 * // Subscribe to payment updates
 * this.paymentSocket.subscribeToPayment(456).subscribe(update => {
 *   console.log('Payment updated:', update);
 * });
 * 
 * // Subscribe to all account updates
 * this.paymentSocket.subscribeToAccount(1).subscribe(update => {
 *   console.log('Account update:', update);
 * });
 * ```
 */

export interface InvoiceStatusUpdate {
  invoiceId: number;
  billComInvoiceId?: string;
  status: string;
  amount?: number;
  paidDate?: Date | null;
  accountId?: number;
  subscriptionId?: number | null;
  updatedAt: Date;
  timestamp: Date;
}

export interface PaymentStatusUpdate {
  paymentId: number;
  invoiceId: number;
  billComPaymentId?: string;
  status: string;
  amount?: number;
  paidAt?: Date | null;
  failureReason?: string | null;
  accountId?: number;
  updatedAt: Date;
  timestamp: Date;
}

export interface SubscriptionStatusUpdate {
  subscriptionId: number;
  status: string;
  accountId?: number;
  updatedAt: Date;
  timestamp: Date;
}

export type SocketConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

@Injectable({
  providedIn: 'root',
})
export class PaymentSocketService implements OnDestroy {
  private socket: Socket | null = null;
  private connectionState$ = new BehaviorSubject<SocketConnectionState>('disconnected');
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 5;
  private readonly reconnectDelay = 3000; // 3 seconds

  // Event subjects for different update types
  private invoiceUpdateSubject = new Subject<InvoiceStatusUpdate>();
  private paymentUpdateSubject = new Subject<PaymentStatusUpdate>();
  private subscriptionUpdateSubject = new Subject<SubscriptionStatusUpdate>();

  // Track subscriptions to prevent duplicate subscriptions
  private subscribedInvoices = new Set<number>();
  private subscribedPayments = new Set<number>();
  private subscribedAccounts = new Set<number>();

  constructor(private authService: AuthService) {
    // Auto-connect when service is instantiated
    this.connect();
  }

  /**
   * Get connection state observable
   */
  getConnectionState(): Observable<SocketConnectionState> {
    return this.connectionState$.asObservable();
  }

  /**
   * Check if socket is connected
   */
  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  /**
   * Get socket ID (if connected)
   */
  getSocketId(): string | null {
    return this.socket?.id || null;
  }

  /**
   * Connect to Socket.IO server
   */
  connect(): void {
    if (this.socket?.connected) {
      console.log('[PaymentSocket] Already connected');
      return;
    }

    if (this.connectionState$.value === 'connecting') {
      console.log('[PaymentSocket] Connection already in progress');
      return;
    }

    this.connectionState$.next('connecting');
    console.log('[PaymentSocket] Connecting to Socket.IO server...');

    try {
      // Get JWT token from auth service
      const token = this.authService.getToken();
      if (!token) {
        console.error('[PaymentSocket] No JWT token available');
        this.connectionState$.next('error');
        return;
      }

      // Build Socket.IO connection URL
      const baseUrl = environment.baseUrl || 'http://localhost:3000';
      const socketUrl = baseUrl.replace('/api', ''); // Remove /api if present

      console.log('[PaymentSocket] Connecting to:', socketUrl);

      // Create Socket.IO connection
      this.socket = io(`${socketUrl}/payments`, {
        path: '/socket.io',
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: this.maxReconnectAttempts,
        reconnectionDelay: this.reconnectDelay,
        reconnectionDelayMax: 10000,
        timeout: 20000,
        auth: {
          token: token,
        },
        query: {
          token: token, // Also pass in query for compatibility
        },
      });

      this.setupEventHandlers();
    } catch (error) {
      console.error('[PaymentSocket] Connection error:', error);
      this.connectionState$.next('error');
      this.handleReconnect();
    }
  }

  /**
   * Disconnect from Socket.IO server
   */
  disconnect(): void {
    if (this.socket) {
      console.log('[PaymentSocket] Disconnecting...');
      this.socket.disconnect();
      this.socket = null;
      this.connectionState$.next('disconnected');
      this.subscribedInvoices.clear();
      this.subscribedPayments.clear();
      this.subscribedAccounts.clear();
    }
  }

  /**
   * Subscribe to invoice status updates
   */
  subscribeToInvoice(invoiceId: number): Observable<InvoiceStatusUpdate> {
    if (!this.socket?.connected) {
      console.warn('[PaymentSocket] Not connected, attempting to connect...');
      this.connect();
      // Wait a bit for connection
      setTimeout(() => {
        if (this.socket?.connected) {
          this.doSubscribeInvoice(invoiceId);
        }
      }, 1000);
    } else {
      this.doSubscribeInvoice(invoiceId);
    }

    return this.invoiceUpdateSubject.asObservable().pipe(
      // Filter to only this invoice
      // Note: In a real implementation, you'd want to filter here
      // For now, we'll rely on the backend to only send relevant updates
    );
  }

  /**
   * Subscribe to payment status updates
   */
  subscribeToPayment(paymentId: number): Observable<PaymentStatusUpdate> {
    if (!this.socket?.connected) {
      console.warn('[PaymentSocket] Not connected, attempting to connect...');
      this.connect();
      setTimeout(() => {
        if (this.socket?.connected) {
          this.doSubscribePayment(paymentId);
        }
      }, 1000);
    } else {
      this.doSubscribePayment(paymentId);
    }

    return this.paymentUpdateSubject.asObservable();
  }

  /**
   * Subscribe to all invoices/payments for an account
   */
  subscribeToAccount(accountId: number): Observable<InvoiceStatusUpdate | PaymentStatusUpdate> {
    if (!this.socket?.connected) {
      console.warn('[PaymentSocket] Not connected, attempting to connect...');
      this.connect();
      setTimeout(() => {
        if (this.socket?.connected) {
          this.doSubscribeAccount(accountId);
        }
      }, 1000);
    } else {
      this.doSubscribeAccount(accountId);
    }

    // Return combined observable
    return new Observable(observer => {
      const invoiceSub = this.invoiceUpdateSubject.subscribe(update => {
        if (update.accountId === accountId) {
          observer.next(update);
        }
      });
      const paymentSub = this.paymentUpdateSubject.subscribe(update => {
        if (update.accountId === accountId) {
          observer.next(update);
        }
      });

      return () => {
        invoiceSub.unsubscribe();
        paymentSub.unsubscribe();
      };
    });
  }

  /**
   * Unsubscribe from invoice updates
   */
  unsubscribeFromInvoice(invoiceId: number): void {
    if (this.socket?.connected && this.subscribedInvoices.has(invoiceId)) {
      this.socket.emit('unsubscribe-invoice', { invoiceId });
      this.subscribedInvoices.delete(invoiceId);
      console.log(`[PaymentSocket] Unsubscribed from invoice ${invoiceId}`);
    }
  }

  /**
   * Unsubscribe from payment updates
   */
  unsubscribeFromPayment(paymentId: number): void {
    if (this.socket?.connected && this.subscribedPayments.has(paymentId)) {
      this.socket.emit('unsubscribe-payment', { paymentId });
      this.subscribedPayments.delete(paymentId);
      console.log(`[PaymentSocket] Unsubscribed from payment ${paymentId}`);
    }
  }

  /**
   * Unsubscribe from account updates
   */
  unsubscribeFromAccount(accountId: number): void {
    if (this.socket?.connected && this.subscribedAccounts.has(accountId)) {
      this.socket.emit('unsubscribe-account', { accountId });
      this.subscribedAccounts.delete(accountId);
      console.log(`[PaymentSocket] Unsubscribed from account ${accountId}`);
    }
  }

  /**
   * PRIVATE METHODS
   */

  private setupEventHandlers(): void {
    if (!this.socket) return;

    // Connection successful
    this.socket.on('connect', () => {
      console.log('[PaymentSocket] Connected! Socket ID:', this.socket?.id);
      this.connectionState$.next('connected');
      this.reconnectAttempts = 0;

      // Re-subscribe to all previous subscriptions
      this.resubscribeAll();
    });

    // Connection confirmation from server
    this.socket.on('connected', (data: { socketId: string; userId: number; accountId: number; timestamp: Date }) => {
      console.log('[PaymentSocket] Server confirmed connection:', data);
    });

    // Disconnection
    this.socket.on('disconnect', (reason: string) => {
      console.log('[PaymentSocket] Disconnected:', reason);
      this.connectionState$.next('disconnected');

      if (reason === 'io server disconnect') {
        // Server disconnected, reconnect manually
        this.socket?.connect();
      } else {
        // Client disconnected or network error, will auto-reconnect
        this.handleReconnect();
      }
    });

    // Connection error
    this.socket.on('connect_error', (error: Error) => {
      console.error('[PaymentSocket] Connection error:', error);
      this.connectionState$.next('error');
      this.handleReconnect();
    });

    // Reconnection attempt
    this.socket.on('reconnect_attempt', (attemptNumber: number) => {
      console.log(`[PaymentSocket] Reconnection attempt ${attemptNumber}`);
      this.reconnectAttempts = attemptNumber;
    });

    // Reconnection successful
    this.socket.on('reconnect', (attemptNumber: number) => {
      console.log(`[PaymentSocket] Reconnected after ${attemptNumber} attempts`);
      this.connectionState$.next('connected');
      this.reconnectAttempts = 0;
      this.resubscribeAll();
    });

    // Reconnection failed
    this.socket.on('reconnect_failed', () => {
      console.error('[PaymentSocket] Reconnection failed after max attempts');
      this.connectionState$.next('error');
    });

    // Subscription confirmation
    this.socket.on('subscribed', (data: { type: string; invoiceId?: number; paymentId?: number; accountId?: number; timestamp: Date }) => {
      console.log('[PaymentSocket] Subscription confirmed:', data);
    });

    // Invoice status update
    this.socket.on('invoice-status-updated', (update: InvoiceStatusUpdate) => {
      console.log('[PaymentSocket] Invoice status updated:', update);
      this.invoiceUpdateSubject.next(update);
    });

    // Payment status update
    this.socket.on('payment-status-updated', (update: PaymentStatusUpdate) => {
      console.log('[PaymentSocket] Payment status updated:', update);
      this.paymentUpdateSubject.next(update);
    });

    // Subscription status update
    this.socket.on('subscription-status-updated', (update: SubscriptionStatusUpdate) => {
      console.log('[PaymentSocket] Subscription status updated:', update);
      this.subscriptionUpdateSubject.next(update);
    });

    // Error from server
    this.socket.on('error', (error: { message: string }) => {
      console.error('[PaymentSocket] Server error:', error);
    });

    // Ping/Pong for health check
    this.socket.on('ping', () => {
      this.socket?.emit('pong');
    });

    this.socket.on('pong', (data: { timestamp: Date }) => {
      console.log('[PaymentSocket] Pong received:', data);
    });
  }

  private doSubscribeInvoice(invoiceId: number): void {
    if (!this.socket?.connected) {
      console.warn('[PaymentSocket] Cannot subscribe: not connected');
      return;
    }

    if (this.subscribedInvoices.has(invoiceId)) {
      console.log(`[PaymentSocket] Already subscribed to invoice ${invoiceId}`);
      return;
    }

    this.socket.emit('subscribe-invoice', { invoiceId });
    this.subscribedInvoices.add(invoiceId);
    console.log(`[PaymentSocket] Subscribed to invoice ${invoiceId}`);
  }

  private doSubscribePayment(paymentId: number): void {
    if (!this.socket?.connected) {
      console.warn('[PaymentSocket] Cannot subscribe: not connected');
      return;
    }

    if (this.subscribedPayments.has(paymentId)) {
      console.log(`[PaymentSocket] Already subscribed to payment ${paymentId}`);
      return;
    }

    this.socket.emit('subscribe-payment', { paymentId });
    this.subscribedPayments.add(paymentId);
    console.log(`[PaymentSocket] Subscribed to payment ${paymentId}`);
  }

  private doSubscribeAccount(accountId: number): void {
    if (!this.socket?.connected) {
      console.warn('[PaymentSocket] Cannot subscribe: not connected');
      return;
    }

    if (this.subscribedAccounts.has(accountId)) {
      console.log(`[PaymentSocket] Already subscribed to account ${accountId}`);
      return;
    }

    this.socket.emit('subscribe-account', { accountId });
    this.subscribedAccounts.add(accountId);
    console.log(`[PaymentSocket] Subscribed to account ${accountId}`);
  }

  private resubscribeAll(): void {
    console.log('[PaymentSocket] Resubscribing to all previous subscriptions...');
    
    // Resubscribe to invoices
    this.subscribedInvoices.forEach(invoiceId => {
      this.doSubscribeInvoice(invoiceId);
    });

    // Resubscribe to payments
    this.subscribedPayments.forEach(paymentId => {
      this.doSubscribePayment(paymentId);
    });

    // Resubscribe to accounts
    this.subscribedAccounts.forEach(accountId => {
      this.doSubscribeAccount(accountId);
    });
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      setTimeout(() => {
        console.log(`[PaymentSocket] Attempting to reconnect (attempt ${this.reconnectAttempts + 1})...`);
        this.connect();
      }, this.reconnectDelay);
    } else {
      console.error('[PaymentSocket] Max reconnection attempts reached');
      this.connectionState$.next('error');
    }
  }

  ngOnDestroy(): void {
    console.log('[PaymentSocket] Service destroyed, disconnecting...');
    this.disconnect();
    this.connectionState$.complete();
    this.invoiceUpdateSubject.complete();
    this.paymentUpdateSubject.complete();
    this.subscriptionUpdateSubject.complete();
  }
}

