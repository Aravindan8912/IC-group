import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, forkJoin, of } from 'rxjs';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { InvoiceService, InvoiceApiData } from './invoice.service';
import { AccountService } from '../account/account.service';
import { SubscriptionService } from '../subscription/subscription.service';
import { Account } from '../models/account';
import { NumberHelper } from '../utilities/number.helper';
import { catchError, debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';

@Component({
    templateUrl: './invoice-edit.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceEditComponent implements OnInit, OnDestroy {
    form!: FormGroup;
    invoiceId!: number;
    accounts: Account[] = [];
    subscriptions: any[] = [];
    paymentMethods: Array<{ id: number; name: string }> = [];
    private readonly destroy$ = new Subject<void>();
    private isInitializing = true;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: InvoiceService,
        private accountService: AccountService,
        private subscriptionService: SubscriptionService,
        private message: NzNotificationService,
        private cdr: ChangeDetectorRef
    ) {
        this.invoiceId = NumberHelper.toNumber(this.activatedRoute.snapshot.params['invoiceId'] || this.activatedRoute.snapshot.params['id']) || 0;
        this.form = this.fb.group({
            invoice: this.fb.group({
                id: [null, Validators.required],
                accountId: [null, Validators.required],
                subscriptionId: [null, Validators.required],
                paymentMethodId: [null],
                amount: [null, [Validators.required, Validators.min(0)]],
                issuedDate: [null, Validators.required],
                dueDate: [null, Validators.required],
                status: ['Draft', Validators.required],
                notes: [null],
            }),
        });
    }

    ngOnInit(): void {
        this.setupAccountSelectionListener();
        this.loadInitialData();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private loadInitialData(): void {
        if (!this.invoiceId) {
            this.message.error('Invoice not found', 'Invalid invoice identifier.');
            this.isInitializing = false;
            this.router.navigate(['/ic-group/subscriptions/invoice/list']);
            return;
        }

        forkJoin({
            accounts: this.accountService.getAllAccountName().pipe(catchError(() => of([] as Account[]))),
            paymentMethods: this.subscriptionService
                .getPaymentMethods({ limit: 100 })
                .pipe(catchError(() => of([]))),
            invoice: this.service.getOne(this.invoiceId).pipe(catchError(() => of(null as InvoiceApiData | null))),
        })
            .pipe(takeUntil(this.destroy$))
            .subscribe(({ accounts, paymentMethods, invoice }) => {
                this.accounts = accounts;
                const pmItems = Array.isArray(paymentMethods) ? paymentMethods : paymentMethods?.data ?? [];
                this.paymentMethods = pmItems.map((pm: any) => ({
                    id: pm.id ?? pm.paymentMethodId ?? pm.value ?? pm.code,
                    name: pm.name ?? pm.methodName ?? pm.type ?? pm.label,
                }));

                if (!invoice) {
                    this.message.error('Invoice not found', 'Unable to load invoice details.');
                    this.isInitializing = false;
                    this.router.navigate(['/ic-group/subscriptions/invoice/list']);
                    return;
                }

                this.patchForm(invoice);
                if (invoice.accountId) {
                    this.loadSubscriptionsForAccount(invoice.accountId, {
                        preselectSubscriptionId: invoice.subscriptionId ?? null,
                        resetSelection: false,
                    });
                }
                this.isInitializing = false;
                this.cdr.markForCheck();
            });
    }

    private setupAccountSelectionListener(): void {
        const accountControl = this.form.get('invoice.accountId');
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
                    this.form.get('invoice.subscriptionId')?.reset(null, { emitEvent: false });
                    this.cdr.markForCheck();
                    return;
                }

                this.loadSubscriptionsForAccount(accountId, {
                    resetSelection: !this.isInitializing,
                    forceRefresh: !this.isInitializing,
                });
            });
    }

    private loadSubscriptionsForAccount(
        accountId: number,
        options: { resetSelection?: boolean; preselectSubscriptionId?: number | null; forceRefresh?: boolean } = {}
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

                const subscriptionControl = this.form.get('invoice.subscriptionId');
                if (options.resetSelection) {
                    subscriptionControl?.reset(null, { emitEvent: false });
                }

                if (options.preselectSubscriptionId) {
                    const hasSubscription = items.some(item => item.id === options.preselectSubscriptionId);
                    subscriptionControl?.patchValue(hasSubscription ? options.preselectSubscriptionId : null, {
                        emitEvent: false,
                    });
                }

                this.cdr.markForCheck();
            });
    }

    private patchForm(invoice: InvoiceApiData): void {
        this.form.patchValue(
            {
                invoice: {
                    id: invoice.id,
                    accountId: invoice.accountId ?? null,
                    subscriptionId: invoice.subscriptionId ?? null,
                    paymentMethodId: invoice.paymentMethodId ?? invoice.paymentMethod?.id ?? null,
                    amount: invoice.amount,
                    issuedDate: invoice.issuedDate ? new Date(invoice.issuedDate) : null,
                    dueDate: invoice.dueDate ? new Date(invoice.dueDate) : null,
                    status: invoice.status ?? 'Draft',
                    notes: invoice.notes ?? null,
                },
            },
            { emitEvent: false }
        );
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.form);
        if (!this.form.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }

        const invoiceToUpdate = this.form.getRawValue().invoice;
        this.service
            .updateInvoice(this.invoiceId, invoiceToUpdate)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: () => {
                    this.message.success('Invoice updated successfully', '', {
                        nzKey: 'key',
                    });
                    this.router.navigate(['/ic-group/subscriptions/invoice/view', this.invoiceId]);
                },
                error: error => CommonFunctions.setFormError(error, this.form),
            });
    }

    cancel(): void {
        this.router.navigate(['/ic-group/subscriptions/invoice/view', this.invoiceId]);
    }
}

