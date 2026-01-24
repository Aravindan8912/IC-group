import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { SubscriptionService } from './subscription.service';
import { AccountService } from '../account/account.service';
import { SubscriptionModel } from '../models/subscription.model';
import { Account } from '../models/account';
import { Subject, combineLatest, of } from 'rxjs';
import { catchError, exhaustMap, filter, finalize, map, tap, switchMap } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SchoolService } from '../shared/services/school.service';
import { formatISO } from 'date-fns';
import { CommonFunctions } from '../utilities/common-functions';
import { environment } from '../../environments/environment';

type SubscriptionForm = FormGroup<{
    accountId: FormControl<number | null>;
    planId: FormControl<number | null>;
    status: FormControl<SubscriptionModel['status'] | null>;
    startDate: FormControl<Date | null>;
    endDate: FormControl<Date | null>;
    noOfSchool: FormControl<number | null>;
    amountPaid: FormControl<number | null>;
    paymentMethodId: FormControl<number | null>;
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
    templateUrl: './subscription-add.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionAddComponent implements OnInit {
    private readonly fb = inject(FormBuilder);
    private readonly router = inject(Router);
    private readonly route = inject(ActivatedRoute);
    private readonly service = inject(SubscriptionService);
    private readonly schoolService = inject(SchoolService);
    private readonly accountService = inject(AccountService);
    private readonly notification = inject(NzNotificationService);
    private readonly destroyRef = inject(DestroyRef);

    readonly accounts = signal<Account[]>([]);
    readonly plans = signal<PlanSummary[]>([]);
    readonly paymentMethods = signal<PaymentMethodSummary[]>([]);
    readonly loading = signal(false);
    readonly actualSchoolCount = signal<number | null>(null);
    readonly loadingSchoolCount = signal(false);

    private readonly save$ = new Subject<void>();

    // Validator must be declared before form initialization
    private schoolCountValidator = (control: AbstractControl): ValidationErrors | null => {
        const enteredCount = control.value;
        const actualCount = this.actualSchoolCount();

        // If no value entered, it's valid (field is optional)
        if (enteredCount === null || enteredCount === undefined || enteredCount === '') {
            return null;
        }

        // Convert to number
        const numValue = typeof enteredCount === 'number' ? enteredCount : Number(enteredCount);
        
        // Check if it's a valid number
        if (isNaN(numValue) || numValue < 0) {
            return { invalidNumber: true };
        }

        // If actual count is not loaded yet, don't validate
        if (actualCount === null) {
            return null;
        }

        // Check if entered count exceeds actual count
        if (numValue > actualCount) {
            return { 
                exceedsSchoolCount: {
                    actualCount: actualCount,
                    enteredCount: numValue
                }
            };
        }

        return null;
    }

    readonly form: SubscriptionForm = this.fb.group({
        accountId: this.fb.control<number | null>(null, [Validators.required]),
        planId: this.fb.control<number | null>(null),
        status: this.fb.control<SubscriptionModel['status'] | null>('Active'),
        startDate: this.fb.control<Date | null>(null),
        endDate: this.fb.control<Date | null>(null),
        noOfSchool: this.fb.control<number | null>(null, [this.schoolCountValidator]),
        amountPaid: this.fb.control<number | null>(null),
        paymentMethodId: this.fb.control<number | null>(null),
    });

    constructor() {}

    ngOnInit(): void {
        this.loadInitialData();
        this.setupAutoDateCalculation();
        this.setupSaveHandler();
    }

    cancel(): void {
        this.router.navigate(['../list'], { relativeTo: this.route });
    }

    save(): void {
        this.form.markAllAsTouched();
        this.save$.next();
    }

    private loadInitialData(): void {
        combineLatest({
            accounts: this.accountService.getClientAccountNames().pipe(catchError(() => of([] as Account[]))),
            paymentMethods: this.service
                .getPaymentMethods({ limit: 100 })
                .pipe(
                    map(response => (Array.isArray(response) ? response : response?.data ?? [])),
                    catchError(() => of([]))
                ),
        })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({ accounts, paymentMethods }) => {
                this.accounts.set(accounts);
                this.paymentMethods.set(paymentMethods.map(normalizePaymentMethod));
            });

        // Load all plans initially (where account_id IS NULL)
        this.loadPlansForAccount(null);

        // Watch for accountId changes and load plans accordingly
        this.form.controls.accountId.valueChanges
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(accountId => {
                // Ensure accountId is a valid number or null
                const validAccountId = accountId !== null && accountId !== undefined 
                    ? (typeof accountId === 'number' ? accountId : (isNaN(Number(accountId)) ? null : Number(accountId)))
                    : null;
                this.loadPlansForAccount(validAccountId);
                // Clear plan selection when account changes
                this.form.controls.planId.patchValue(null, { emitEvent: false });
                // Load school count when account changes
                this.loadSchoolCount(validAccountId);
            });
    }

    private loadPlansForAccount(accountId: number | null): void {
        // Ensure accountId is a valid number before passing to getPlans
        let accountIdValue: number | undefined = undefined;
        
        if (accountId !== null && accountId !== undefined) {
            // Convert to number if it's not already
            const numValue = typeof accountId === 'number' ? accountId : Number(accountId);
            if (!isNaN(numValue) && numValue > 0) {
                accountIdValue = numValue;
            }
        }

        this.service
            .getPlans(accountIdValue)
            .pipe(
                map(response => {
                    // Handle NzTableData response format
                    const data = response?.data ?? [];
                    return Array.isArray(data) ? data.map(normalizePlan) : [];
                }),
                catchError((error) => {
                    console.error('Error loading plans:', error);
                    return of([]);
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(plans => {
                this.plans.set(plans);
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

    private setupSaveHandler(): void {
        this.save$
            .pipe(
                filter(() => this.form.valid && !this.loading()),
                tap(() => this.loading.set(true)),
                exhaustMap(() => {
                    const payload = this.buildPayload();
                    return this.service.create(payload).pipe(
                        tap(() => {
                            if (payload.accountId) {
                                this.schoolService.invalidateAccount(payload.accountId);
                            }
                            this.notification.success('Subscription created', 'The subscription was created successfully.');
                            this.router.navigate(['../list'], { relativeTo: this.route });
                        }),
                        finalize(() => this.loading.set(false))
                    );
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe({
                error: (error) => {
                    console.error('Error creating subscription:', error);
                    console.error('Error details:', {
                        status: error?.status,
                        statusText: error?.statusText,
                        message: error?.message,
                        error: error?.error,
                        url: error?.url
                    });
                    CommonFunctions.setFormError(error, this.form);
                    const errorMessage = error?.error?.message || error?.message || 'Unable to create subscription. Please check the form for errors.';
                    this.notification.error('Create failed', errorMessage);
                },
            });
    }

    private buildPayload(): SubscriptionModel {
        const raw = this.form.getRawValue();
        const payload: SubscriptionModel = {};

        if (typeof raw.accountId === 'number') {
            payload.accountId = raw.accountId;
        }
        if (typeof raw.planId === 'number') {
            payload.planId = raw.planId;
        }
        if (raw.status) {
            payload.status = raw.status;
        }
        if (raw.startDate instanceof Date) {
            payload.startDate = raw.startDate.toISOString();
        }
        if (raw.endDate instanceof Date) {
            payload.endDate = raw.endDate.toISOString();
        }
        if (typeof raw.noOfSchool === 'number') {
            payload.noOfSchool = raw.noOfSchool;
        }
        if (typeof raw.amountPaid === 'number') {
            payload.amountPaid = raw.amountPaid;
        }
        if (typeof raw.paymentMethodId === 'number') {
            payload.paymentMethodId = raw.paymentMethodId;
        }

        return payload;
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

    private loadSchoolCount(accountId: number | null): void {
        if (!accountId || accountId <= 0) {
            this.actualSchoolCount.set(null);
            // Re-validate noOfSchool when account changes
            this.form.controls.noOfSchool.updateValueAndValidity();
            return;
        }

        this.loadingSchoolCount.set(true);
        this.schoolService
            .getSchoolCount(accountId, { forceRefresh: false })
            .pipe(
                catchError((error) => {
                    console.error('Error loading school count:', error);
                    this.actualSchoolCount.set(null);
                    return of(0);
                }),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(count => {
                this.actualSchoolCount.set(count);
                this.loadingSchoolCount.set(false);
                // Re-validate noOfSchool after school count is loaded
                this.form.controls.noOfSchool.updateValueAndValidity();
            });
    }

    getSchoolCountErrorTip(control: AbstractControl): string | undefined {
        if (!control.errors || !control.touched) {
            return undefined;
        }

        if (control.errors['exceedsSchoolCount']) {
            const error = control.errors['exceedsSchoolCount'];
            return `Number of schools cannot exceed the available school count (${error.actualCount}). You entered ${error.enteredCount}.`;
        }

        if (control.errors['invalidNumber']) {
            return 'Please enter a valid number (0 or greater).';
        }

        return undefined;
    }

    getSchoolCountValidateStatus(): 'error' | 'success' | 'validating' | '' {
        const control = this.form.controls.noOfSchool;
        if (!control.touched) {
            return '';
        }

        if (this.loadingSchoolCount()) {
            return 'validating';
        }

        if (control.errors && (control.errors['exceedsSchoolCount'] || control.errors['invalidNumber'])) {
            return 'error';
        }

        if (control.valid && control.value !== null && control.value !== undefined) {
            return 'success';
        }

        return '';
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

