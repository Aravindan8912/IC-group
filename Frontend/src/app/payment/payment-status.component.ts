import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, interval, Subscription } from 'rxjs';
import { takeUntil, switchMap, catchError } from 'rxjs/operators';
import { PaymentService } from './payment.service';
import { Payment, PaymentStatus } from '../models/payment';

/**
 * Payment Status Component
 * Handles payment status checking and polling when user returns from Bill.com
 */
@Component({
    selector: 'app-payment-status',
    templateUrl: './payment-status.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentStatusComponent implements OnInit, OnDestroy {
    invoiceId: number | null = null;
    payment: Payment | null = null;
    loading = true;
    polling = false;
    pollInterval: Subscription | null = null;
    
    private destroy$ = new Subject<void>();
    private readonly POLL_INTERVAL_MS = 3000; // Poll every 3 seconds
    private readonly MAX_POLL_DURATION_MS = 5 * 60 * 1000; // Stop after 5 minutes

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private paymentService: PaymentService,
        private notification: NzNotificationService,
        private cdr: ChangeDetectorRef
    ) {}

    ngOnInit(): void {
        // Get invoice ID from query params or route params
        const invoiceIdParam = this.route.snapshot.queryParams['invoiceId'] || 
                               this.route.snapshot.params['invoiceId'];
        
        if (invoiceIdParam) {
            this.invoiceId = parseInt(invoiceIdParam, 10);
            this.updateStatusFromBillCom();
        } else {
            this.notification.error('Missing Invoice ID', 'Invoice ID is required to check payment status.');
            this.loading = false;
            this.cdr.markForCheck();
        }
    }

    ngOnDestroy(): void {
        this.stopPolling();
        this.destroy$.next();
        this.destroy$.complete();
    }

    /**
     * Update payment status from Bill.com API
     * Called on page load to sync latest status
     */
    updateStatusFromBillCom(): void {
        if (!this.invoiceId) {
            return;
        }

        this.loading = true;
        this.cdr.markForCheck();

        this.paymentService
            .updatePaymentStatusFromBillCom(this.invoiceId)
            .pipe(
                takeUntil(this.destroy$),
                catchError((error) => {
                    console.error('Error updating payment status:', error);
                    this.notification.error(
                        'Update Failed',
                        error.error?.message || 'Failed to update payment status. Will try polling instead.'
                    );
                    // Fall back to polling
                    this.startPolling();
                    return [];
                })
            )
            .subscribe({
                next: (response) => {
                    this.payment = response.payment;
                    this.loading = false;
                    this.cdr.markForCheck();

                    if (response.paymentUpdated || response.invoiceUpdated) {
                        this.notification.success(
                            'Status Updated',
                            'Payment status has been updated from Bill.com.'
                        );
                    }

                    // Handle based on payment status
                    this.handlePaymentStatus(response.payment.status);
                },
            });
    }

    /**
     * Start polling payment status
     */
    startPolling(): void {
        if (this.polling || !this.invoiceId) {
            return;
        }

        this.polling = true;
        this.cdr.markForCheck();

        // Poll every 3 seconds
        this.pollInterval = interval(this.POLL_INTERVAL_MS)
            .pipe(
                takeUntil(this.destroy$),
                switchMap(() => 
                    this.paymentService.getPaymentStatus(undefined, this.invoiceId!).pipe(
                        catchError((error) => {
                            console.error('Error polling payment status:', error);
                            return [];
                        })
                    )
                )
            )
            .subscribe({
                next: (payment) => {
                    this.payment = payment;
                    this.cdr.markForCheck();

                    // Check if payment is in terminal state
                    if (payment.status === PaymentStatus.PAID || payment.status === PaymentStatus.FAILED) {
                        this.stopPolling();
                        this.handlePaymentStatus(payment.status);
                    }
                },
            });

        // Stop polling after max duration
        setTimeout(() => {
            this.stopPolling();
            if (this.payment?.status !== PaymentStatus.PAID && 
                this.payment?.status !== PaymentStatus.FAILED) {
                this.notification.warning(
                    'Polling Timeout',
                    'Payment status check timed out. Please check manually or try again later.'
                );
            }
        }, this.MAX_POLL_DURATION_MS);
    }

    /**
     * Stop polling payment status
     */
    stopPolling(): void {
        if (this.pollInterval) {
            this.pollInterval.unsubscribe();
            this.pollInterval = null;
        }
        this.polling = false;
        this.cdr.markForCheck();
    }

    /**
     * Handle payment status changes
     */
    private handlePaymentStatus(status: PaymentStatus): void {
        switch (status) {
            case PaymentStatus.PAID:
                this.notification.success(
                    'Payment Completed',
                    'Your payment has been successfully processed!'
                );
                // Navigate to success page or payment list after delay
                setTimeout(() => {
                    this.router.navigate(['/ic-group/subscriptions/payment/list'], {
                        queryParams: { status: 'paid', invoiceId: this.invoiceId }
                    });
                }, 2000);
                break;

            case PaymentStatus.FAILED:
                const failureReason = this.payment?.failureReason || 'Payment could not be processed';
                this.notification.error(
                    'Payment Failed',
                    failureReason
                );
                // Navigate to payment list after delay
                setTimeout(() => {
                    this.router.navigate(['/ic-group/subscriptions/payment/list'], {
                        queryParams: { status: 'failed', invoiceId: this.invoiceId }
                    });
                }, 3000);
                break;

            case PaymentStatus.PROCESSING:
                this.notification.info(
                    'Payment Processing',
                    'Your payment is being processed. This may take a few moments for card payments or 1-3 business days for ACH payments.'
                );
                // Start polling if not already polling
                if (!this.polling) {
                    this.startPolling();
                }
                break;

            case PaymentStatus.PENDING:
                this.notification.info(
                    'Payment Pending',
                    'Payment is pending. Please complete the payment on Bill.com if you haven\'t already.'
                );
                // Start polling if not already polling
                if (!this.polling) {
                    this.startPolling();
                }
                break;

            default:
                // For other statuses, start polling
                if (!this.polling) {
                    this.startPolling();
                }
                break;
        }
    }

    /**
     * Manual refresh button handler
     */
    refreshStatus(): void {
        this.updateStatusFromBillCom();
    }

    /**
     * Get status display text
     */
    getStatusText(status: PaymentStatus): string {
        switch (status) {
            case PaymentStatus.PAID:
                return 'Paid';
            case PaymentStatus.FAILED:
                return 'Failed';
            case PaymentStatus.PROCESSING:
                return 'Processing';
            case PaymentStatus.PENDING:
                return 'Pending';
            case PaymentStatus.UNPAID:
                return 'Unpaid';
            case PaymentStatus.OVERDUE:
                return 'Overdue';
            default:
                return status;
        }
    }

    /**
     * Get status color for display
     */
    getStatusColor(status: PaymentStatus): string {
        switch (status) {
            case PaymentStatus.PAID:
                return 'green';
            case PaymentStatus.FAILED:
                return 'red';
            case PaymentStatus.PROCESSING:
                return 'blue';
            case PaymentStatus.PENDING:
                return 'orange';
            case PaymentStatus.OVERDUE:
                return 'red';
            default:
                return 'default';
        }
    }

    /**
     * Navigate back to payment list
     */
    goToPaymentList(): void {
        this.router.navigate(['/ic-group/subscriptions/payment/list']);
    }
}

