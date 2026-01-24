import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { InvoiceService } from './invoice.service';
import { AccountService } from '../account/account.service';
import { SubscriptionService } from '../subscription/subscription.service';
import { Account } from '../models/account';
import { Plan } from '../models/plan';
import { NzTableData } from '../utilities/nz-table.adapter';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, forkJoin, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';

@Component({
    selector: 'app-invoice-add',
    templateUrl: './invoice-add.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceAddComponent implements OnInit, OnDestroy {
    form: FormGroup;
    accounts: Account[] = [];
    subscriptions: any[] = [];
    plans: Array<{ id: number; name: string; price?: number }> = [];
    paymentMethods: Array<{ id: number; name: string }> = [];
    private destroy$ = new Subject<void>();
    private readonly initialAccountId: number | null;
    private readonly initialSubscriptionId: number | null;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private route: ActivatedRoute,
        private service: InvoiceService,
        private accountService: AccountService,
        private subscriptionService: SubscriptionService,
        private notification: NzNotificationService,
        private cdr: ChangeDetectorRef,
    ) {
        this.form = this.fb.group({
            accountId: [null, [Validators.required]],
            subscriptionId: [null],
            planId: [null],
            paymentMethodId: [null],
            dueDate: [null],
            issuedDate: [null],
            amount: [null],
            status: ['Draft'],
            noOfSchool: [null],
        });

        const queryParams = this.route.snapshot.queryParamMap;
        this.initialAccountId = this.toNumberOrNull(queryParams.get('accountId'));
        this.initialSubscriptionId = this.toNumberOrNull(queryParams.get('subscriptionId'));
    }

    cancel(): void {
        this.router.navigate(['list'], { relativeTo: this.route.parent });
    }

    save(): void {
        if (this.form.invalid) return;

        // Collect all form data - backend will handle all validation and processing
        const invoiceData: any = {
            accountId: this.form.get('accountId')?.value,
            amount: this.form.get('amount')?.value,
            status: this.form.get('status')?.value || 'Draft',
        };

        // Add optional fields - backend will validate these
        const subId = this.form.get('subscriptionId')?.value;
        if (subId) {
            invoiceData.subscriptionId = subId;
        }

        // If planId is provided and no subscriptionId, backend will create subscription automatically
        const planId = this.form.get('planId')?.value;
        if (planId && !subId) {
            invoiceData.planId = planId;
            
            // Include number of schools if provided (for subscription creation)
            const noOfSchool = this.form.get('noOfSchool')?.value;
            if (noOfSchool != null) {
                invoiceData.noOfSchool = noOfSchool;
            }
        }

        const paymentMethodId = this.form.get('paymentMethodId')?.value;
        if (paymentMethodId) {
            invoiceData.paymentMethodId = paymentMethodId;
        }

        // Format dates properly for backend
        const issuedDate = this.form.get('issuedDate')?.value;
        if (issuedDate) {
            invoiceData.invoiceDate = issuedDate instanceof Date 
                ? issuedDate.toISOString().split('T')[0] 
                : issuedDate;
        }

        const dueDate = this.form.get('dueDate')?.value;
        if (dueDate) {
            invoiceData.dueDate = dueDate instanceof Date 
                ? dueDate.toISOString().split('T')[0] 
                : dueDate;
        }
        
        // Send all data to backend - backend will:
        // 1. Validate all data
        // 2. Generate invoice number automatically
        // 3. Set default dates if needed
        // 4. Validate account, subscription, and payment method exist
        // 5. Save to database
        this.service.createInvoice(invoiceData)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (invoice) => {
                    this.notification.success(
                        'Invoice created', 
                        `Invoice ${invoice.invoiceNumber || invoice.id} was created successfully.`
                    );
                    this.router.navigate(['/ic-group/subscriptions/invoice/list']);
                },
                error: (error) => {
                    console.error('Error creating invoice:', error);
                    const errorMessage = error?.error?.message || error?.message || 'Failed to create invoice';
                    this.notification.error('Error', errorMessage);
                    this.cdr.markForCheck();
                }
            });
    }

    ngOnInit(): void {
        this.setupAccountSelectionListener();
        this.setupSubscriptionSelectionListener();
        this.loadInitialData();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private loadInitialData(): void {
        forkJoin({
            accounts: this.accountService.getAllAccountName().pipe(catchError(() => of([] as Account[]))),
            paymentMethods: this.service.getPaymentMethods().pipe(catchError(() => of([]))),
        })
            .pipe(takeUntil(this.destroy$))
            .subscribe(({ accounts, paymentMethods }) => {
                this.accounts = accounts;
                this.paymentMethods = Array.isArray(paymentMethods) ? paymentMethods : [];

                // Load plans from backend database (unique plans)
                this.loadPlans();

                if (this.initialAccountId) {
                    this.form.get('accountId')?.patchValue(this.initialAccountId, { emitEvent: false });
                    this.loadSubscriptionsForAccount(this.initialAccountId, {
                        preselectSubscriptionId: this.initialSubscriptionId,
                        emitSubscriptionChange: true,
                    });
                }

                this.cdr.markForCheck();
            });
    }

    private loadPlans(accountId?: number): void {
        this.subscriptionService.getPlans(accountId)
            .pipe(
                catchError(() => of(new NzTableData<any>())),
                takeUntil(this.destroy$)
            )
            .subscribe(plansData => {
                const plansArray = plansData.data || [];
                // Remove duplicates by plan id and create unique list
                const uniquePlansMap = new Map<number, { id: number; name: string; price?: number }>();
                
                plansArray.forEach((plan: any) => {
                    if (plan.id && !uniquePlansMap.has(plan.id)) {
                        uniquePlansMap.set(plan.id, {
                            id: plan.id,
                            name: plan.name || `Plan #${plan.id}`,
                            price: plan.price || plan.amount || null,
                        });
                    }
                });

                this.plans = Array.from(uniquePlansMap.values());
                this.cdr.markForCheck();
            });
    }

    private setupAccountSelectionListener(): void {
        const accountControl = this.form.get('accountId');
        if (!accountControl) {
            return;
        }

        accountControl.valueChanges
            .pipe(
                debounceTime(200),
                distinctUntilChanged(),
                takeUntil(this.destroy$)
            )
            .subscribe((accountId: number | null) => {
                if (!accountId) {
                    this.subscriptions = [];
                    this.form.get('subscriptionId')?.reset(null, { emitEvent: false });
                    this.cdr.markForCheck();
                    return;
                }

                this.loadSubscriptionsForAccount(accountId, { resetSelection: true });
                // Reload plans filtered by account if needed
                this.loadPlans(accountId);
            });
    }

    private setupSubscriptionSelectionListener(): void {
        const subscriptionControl = this.form.get('subscriptionId');
        const planControl = this.form.get('planId');
        
        if (subscriptionControl) {
            subscriptionControl.valueChanges
                .pipe(
                    debounceTime(100),
                    distinctUntilChanged(),
                    takeUntil(this.destroy$)
                )
                .subscribe((subscriptionId: number | null) => {
                    this.onSubscriptionSelected(subscriptionId);
                });
        }

        // Listen to plan selection changes
        if (planControl) {
            planControl.valueChanges
                .pipe(
                    debounceTime(100),
                    distinctUntilChanged(),
                    takeUntil(this.destroy$)
                )
                .subscribe((planId: number | null) => {
                    this.onPlanSelected(planId);
                });
        }
    }

    private onPlanSelected(planId: number | null): void {
        const amountControl = this.form.get('amount');

        if (!planId) {
            amountControl?.reset(null, { emitEvent: false });
            this.cdr.markForCheck();
            return;
        }

        const plan = this.plans.find(p => p.id === planId);
        if (plan && plan.price != null) {
            amountControl?.patchValue(plan.price, { emitEvent: false });
        }

        this.cdr.markForCheck();
    }

    private loadSubscriptionsForAccount(
        accountId: number,
        options: { resetSelection?: boolean; preselectSubscriptionId?: number | null; emitSubscriptionChange?: boolean } = {}
    ): void {
        this.subscriptionService
            .getByAccount(accountId, { join: 'plan' })
            .pipe(
                catchError(() => of({ data: [] as any[] })),
                takeUntil(this.destroy$)
            )
            .subscribe(res => {
                const items = Array.isArray(res) ? res : res?.data ?? [];
                this.subscriptions = items;

                const subscriptionControl = this.form.get('subscriptionId');
                if (options.resetSelection) {
                    subscriptionControl?.reset(null, { emitEvent: false });
                }

                if (options.preselectSubscriptionId) {
                    const hasSubscription = items.some(item => item.id === options.preselectSubscriptionId);
                    subscriptionControl?.patchValue(hasSubscription ? options.preselectSubscriptionId : null, {
                        emitEvent: options.emitSubscriptionChange ?? false,
                    });
                } else if (!options.resetSelection && items.length === 1) {
                    subscriptionControl?.patchValue(items[0].id, { emitEvent: options.emitSubscriptionChange ?? true });
                }

                this.cdr.markForCheck();
            });
    }

    private onSubscriptionSelected(subscriptionId: number | null): void {
        const amountControl = this.form.get('amount');
        const issuedControl = this.form.get('issuedDate');
        const dueControl = this.form.get('dueDate');

        if (!subscriptionId) {
            amountControl?.reset(null, { emitEvent: false });
            issuedControl?.reset(null, { emitEvent: false });
            dueControl?.reset(null, { emitEvent: false });
            this.cdr.markForCheck();
            return;
        }

        const subscription = this.subscriptions.find(s => s.id === subscriptionId);
        if (!subscription) {
            this.cdr.markForCheck();
            return;
        }

        const price = subscription?.plan?.price ?? subscription?.price ?? null;
        if (price != null) {
            amountControl?.patchValue(price, { emitEvent: false });
        }

        if (subscription?.startDate) {
            const issuedDate = new Date(subscription.startDate);
            if (!Number.isNaN(issuedDate.getTime())) {
                issuedControl?.patchValue(issuedDate, { emitEvent: false });
            }
        }

        if (subscription?.endDate) {
            const dueDate = new Date(subscription.endDate);
            if (!Number.isNaN(dueDate.getTime())) {
                dueControl?.patchValue(dueDate, { emitEvent: false });
            }
        }

        this.cdr.markForCheck();
    }

    private toNumberOrNull(value: string | null): number | null {
        if (!value) {
            return null;
        }
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    }
}


