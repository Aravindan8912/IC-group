import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { PaymentService } from "./payment.service";
import { Payment, PaymentStatus } from "../models/payment";
import { ActivatedRoute, Router } from "@angular/router";
import { NumberHelper } from "../utilities/number.helper";
import { Subject, of } from "rxjs";
import { takeUntil, switchMap, map } from "rxjs/operators";
import { AuthService } from "../auth/auth.service";
import { AccountTypeId } from "../models/helpers/account-type.helper";

@Component({
    selector: 'app-payment-view',
    templateUrl: './payment-view.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentViewComponent implements OnInit, OnDestroy {
    id: number;
    data: Payment | null = null;

    private destroy$ = new Subject<void>();

    constructor(
        private activatedRoute: ActivatedRoute,
        private paymentService: PaymentService,
        private cdr: ChangeDetectorRef,
        private authService: AuthService,
        private router: Router
    ) {
        // Check both route params and query params for paymentId
        const routeParam = this.activatedRoute.snapshot.params['id'] || this.activatedRoute.snapshot.params['paymentId'];
        const queryParam = this.activatedRoute.snapshot.queryParams['paymentId'];
        this.id = NumberHelper.toNumber(routeParam || queryParam) || 0;
    }

    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    ngOnInit(): void {
        // Watch for changes in both route params and query params
        this.activatedRoute.params
            .pipe(
                switchMap(params => {
                    const routeParam = params['id'] || params['paymentId'];
                    return this.activatedRoute.queryParams.pipe(
                        map(queryParams => {
                            return NumberHelper.toNumber(routeParam || queryParams['paymentId']) || 0;
                        })
                    );
                }),
                switchMap(paymentId => {
                    this.id = paymentId;
                    if (paymentId) {
                        return this.paymentService.getPayment(paymentId);
                    }
                    return of(null);
                }),
                takeUntil(this.destroy$)
            )
            .subscribe({
                next: (res: Payment | null) => {
                    if (res) {
                        this.data = res;
                        this.cdr.markForCheck();
                    }
                },
                error: (err: any) => {
                    console.error('Error loading payment:', err);
                    this.cdr.markForCheck();
                }
            });
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    getStatusColor(status?: PaymentStatus | string): string {
        if (!status) return 'default';
        const statusLower = status.toLowerCase();
        switch (statusLower) {
            case 'paid':
                return 'green';
            case 'unpaid':
                return 'orange';
            case 'overdue':
                return 'red';
            default:
                return 'default';
        }
    }

    getStatusDisplay(status?: PaymentStatus | string): string {
        if (!status) return 'N/A';
        return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
    }

    isUpdated(): boolean {
        if (!this.data?.updatedAt || !this.data?.createdAt) return false;
        return this.data.updatedAt !== this.data.createdAt;
    }

    editPayment(): void {
        this.router.navigate(['/ic-group/subscriptions/payment/edit', this.id]);
    }
}