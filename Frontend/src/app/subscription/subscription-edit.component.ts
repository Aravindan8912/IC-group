import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { combineLatest, of } from 'rxjs';
import { catchError, finalize, map } from 'rxjs/operators';
import { formatISO } from 'date-fns';
import { SubscriptionService } from './subscription.service';
import { AccountService } from '../account/account.service';
import { SubscriptionModel } from '../models/subscription.model';
import { Account } from '../models/account';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonFunctions } from '../utilities/common-functions';
import { SchoolService } from '../shared/services/school.service';

type SubscriptionEditForm = FormGroup<{
    planId: FormControl<number | null>;
    status: FormControl<SubscriptionModel['status'] | null>;
    startDate: FormControl<Date | null>;
    endDate: FormControl<Date | null>;
    noOfSchool: FormControl<number | null>;
    amountPaid: FormControl<number | null>;
    paymentMethodId: FormControl<number | null>;
    accountId: FormControl<number | null>;
    remainingDueDate: FormControl<number | null>;
}>;

interface PlanSummary {
    id: number;
    name: string;
    price?: number;
}

interface PaymentMethodSummary {
    id: number;
    name: string;
}

@Component({
    templateUrl: './subscription-edit.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionEditComponent {
    private readonly fb = inject(FormBuilder);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly service = inject(SubscriptionService);
    private readonly accountService = inject(AccountService);
    private readonly notification = inject(NzNotificationService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly schoolService = inject(SchoolService);

    private readonly subscriptionId = this.resolveSubscriptionId();
    private subscriptionAccountId: number | null = null;

    readonly form: SubscriptionEditForm = this.fb.group({
        accountId: this.fb.control<number | null>({ value: null, disabled: true }),
        planId: this.fb.control<number | null>(null),
        status: this.fb.control<SubscriptionModel['status'] | null>('Active'),
        startDate: this.fb.control<Date | null>(null),
        endDate: this.fb.control<Date | null>(null),
        noOfSchool: this.fb.control<number | null>(null),
        amountPaid: this.fb.control<number | null>(null),
        paymentMethodId: this.fb.control<number | null>(null),
        remainingDueDate: this.fb.control<number | null>(null),
    });

    readonly accounts = signal<Account[]>([]);
    readonly plans = signal<PlanSummary[]>([]);
    readonly paymentMethods = signal<PaymentMethodSummary[]>([]);
    readonly loading = signal(false);

    constructor() {
        this.loadInitialData();
        this.setupAutoDateCalculation();
    }

    submitForm(): void {
        this.form.markAllAsTouched();
        if (this.form.invalid || this.loading()) {
            return;
        }

        const payload = this.buildPayload();
        this.loading.set(true);
        this.service
            .update(this.subscriptionId, payload)
            .pipe(
                finalize(() => this.loading.set(false)),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
            next: () => {
                    if (this.subscriptionAccountId) {
                        this.schoolService.invalidateAccount(this.subscriptionAccountId);
                    }
                    this.notification.success('Subscription updated successfully', '');
                this.router.navigate(['/ic-group/subscriptions', this.subscriptionId, 'view']);
            },
            error: error => CommonFunctions.setFormError(error, this.form),
        });
    }

    cancel(): void {
        this.router.navigate(['../view', this.subscriptionId], { relativeTo: this.route });
    }

    private loadInitialData(): void {
        if (!this.subscriptionId) {
            this.notification.error('Subscription not found', 'Invalid subscription identifier.');
            this.router.navigate(['/ic-group/subscriptions/list']);
            return;
        }

        combineLatest({
            accounts: this.accountService.getClientAccountNames().pipe(catchError(() => of([] as Account[]))),
            plans: this.service
                .getPlans() // Get all plans (no accountId filter)
                .pipe(
                    map(response => {
                        // Handle NzTableData response format
                        const data = response?.data ?? [];
                        return Array.isArray(data) ? data : [];
                    }),
                    catchError(() => of([]))
                ),
            paymentMethods: this.service
                .getPaymentMethods({ limit: 100 })
                .pipe(
                    map(response => (Array.isArray(response) ? response : response?.data ?? [])),
                    catchError(() => of([]))
                ),
            subscription: this.service.getOne(this.subscriptionId).pipe(catchError(() => of(null))),
        })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({ accounts, plans, paymentMethods, subscription }) => {
                this.accounts.set(accounts);
                this.plans.set(plans.map(normalizePlan));
                this.paymentMethods.set(paymentMethods.map(normalizePaymentMethod));

                if (!subscription) {
                    this.notification.error('Subscription not found', 'Unable to load subscription details.');
                    this.router.navigate(['/ic-group/subscriptions/list']);
                    return;
                }

                this.patchForm(subscription);
            });
    }

    private setupAutoDateCalculation(): void {
        this.form.controls.planId.valueChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                const startCtrl = this.form.controls.startDate;
                if (!startCtrl.value) {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    startCtrl.patchValue(today, { emitEvent: false });
                }
                this.updateEndDateIfPossible();
            });

        this.form.controls.startDate.valueChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.updateEndDateIfPossible();
            });
    }

    private updateEndDateIfPossible(): void {
        const planId = this.form.controls.planId.value;
        const startDate = this.form.controls.startDate.value;
        if (!planId || !startDate) return;

        const plan = this.plans().find(p => p.id === planId);
        const durationYears = plan ? getPlanDurationYears(plan.name) : null;
        if (!durationYears) return;

        const start = new Date(startDate);
        if (Number.isNaN(start.getTime())) return;
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setFullYear(end.getFullYear() + durationYears);
        this.form.controls.endDate.patchValue(end, { emitEvent: false });
    }

    private patchForm(subscription: SubscriptionModel): void {
        const accountId = subscription.accountId ?? subscription.account?.id ?? null;
        this.subscriptionAccountId = typeof accountId === 'number' ? accountId : null;

        this.form.patchValue({
            accountId,
            planId: subscription.planId ?? subscription.plan?.id ?? null,
            status: subscription.status ?? 'Active',
            startDate: subscription.startDate ? new Date(subscription.startDate) : null,
            endDate: subscription.endDate ? new Date(subscription.endDate) : null,
            noOfSchool: subscription.noOfSchool ?? null,
            amountPaid: subscription.amountPaid ?? null,
            paymentMethodId: subscription.paymentMethodId ?? subscription.paymentMethod?.id ?? null,
            remainingDueDate: typeof subscription.remainingDueDate === 'number' ? subscription.remainingDueDate : (subscription.remainingDueDate ? Number(subscription.remainingDueDate) : null),
        });
    }

    private buildPayload(): SubscriptionModel {
        const raw = this.form.getRawValue();
        const payload: SubscriptionModel = {};

        if (typeof raw.planId === 'number') {
            payload.planId = raw.planId;
        }
        if (raw.status) {
            payload.status = raw.status;
        }
        if (raw.startDate instanceof Date) {
            payload.startDate = formatISO(raw.startDate, { representation: 'date' }) + 'T00:00:00Z';
        }
        if (raw.endDate instanceof Date) {
            payload.endDate = formatISO(raw.endDate, { representation: 'date' }) + 'T00:00:00Z';
        }
        if (typeof raw.noOfSchool === 'number') {
            payload.noOfSchool = raw.noOfSchool;
        }
        // Coerce amountPaid to number (input may provide string)
        const amountVal = raw.amountPaid as unknown as number | string | null | undefined;
        if (amountVal !== null && amountVal !== undefined && String(amountVal).trim() !== '') {
            const amountNum = typeof amountVal === 'number' ? amountVal : Number(amountVal);
            if (Number.isFinite(amountNum)) {
                payload.amountPaid = amountNum;
            }
        }
        // Coerce paymentMethodId to number
        const pmId = raw.paymentMethodId as unknown as number | string | null | undefined;
        if (pmId !== null && pmId !== undefined && String(pmId).trim() !== '') {
            const pmNum = typeof pmId === 'number' ? pmId : Number(pmId);
            if (Number.isFinite(pmNum)) {
                payload.paymentMethodId = pmNum;
            }
        }
        // Coerce remainingDueDate to number (input may provide string)
        const remainingDueDateVal = raw.remainingDueDate as unknown as number | string | null | undefined;
        if (remainingDueDateVal !== null && remainingDueDateVal !== undefined && String(remainingDueDateVal).trim() !== '') {
            const remainingDueDateNum = typeof remainingDueDateVal === 'number' ? remainingDueDateVal : Number(remainingDueDateVal);
            if (Number.isFinite(remainingDueDateNum)) {
                payload.remainingDueDate = remainingDueDateNum;
            }
        }

        return payload;
    }

    private resolveSubscriptionId(): number {
        const parentParam =
            this.route.parent?.snapshot.paramMap.get('subscriptionId') ??
            this.route.parent?.snapshot.paramMap.get('id');
        const selfParam =
            this.route.snapshot.paramMap.get('subscriptionId') ??
            this.route.snapshot.paramMap.get('id');
        return Number(parentParam ?? selfParam ?? 0) || 0;
    }
}

function getPlanDurationYears(planName: string): number | null {
    if (!planName) return null;
    const name = planName.toLowerCase();
    if (name.includes('annual')) return 1;

    const numericMatch = name.match(/(\d+)\s*(?:-|\s)*(year|yr|years)/);
    if (numericMatch) {
        const years = Number.parseInt(numericMatch[1], 10);
        if (!Number.isNaN(years) && years > 0) {
            return years;
        }
    }

    const numberWords: Record<string, number> = {
        one: 1,
        two: 2,
        three: 3,
        four: 4,
        five: 5,
    };
    const wordMatch = name.match(/(one|two|three|four|five)\s*(?:-|\s)*(year|yr|years)/);
    if (wordMatch) {
        const years = numberWords[wordMatch[1]];
        if (years) {
            return years;
        }
    }

    return null;
}

function normalizePlan(plan: any): PlanSummary {
    const idCandidate = plan?.id ?? plan?.planId ?? plan?.value;
    const idNumber = typeof idCandidate === 'number' ? idCandidate : Number(idCandidate ?? 0);
    return {
        id: Number.isFinite(idNumber) && idNumber > 0 ? idNumber : 0,
        name: plan?.name ?? plan?.label ?? 'Unnamed Plan',
        price: plan?.price,
    };
}

function normalizePaymentMethod(method: any): PaymentMethodSummary {
    const idCandidate = method?.id ?? method?.paymentMethodId ?? method?.value;
    const idNumber = typeof idCandidate === 'number' ? idCandidate : Number(idCandidate ?? 0);
    return {
        id: Number.isFinite(idNumber) && idNumber > 0 ? idNumber : 0,
        name: method?.name ?? method?.methodName ?? method?.label ?? 'Unknown',
    };
}
