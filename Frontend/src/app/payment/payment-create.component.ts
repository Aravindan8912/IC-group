import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, Subscription, of } from 'rxjs';
import { distinctUntilChanged, switchMap, filter, tap, catchError, debounceTime, startWith, map, takeUntil } from 'rxjs/operators';

import { InvoiceService } from '../invoice/invoice.service';
import { AccountService } from '../account/account.service';
import { PaymentMethodService } from '../payment-method/payment-method.service';
import { PaymentService } from './payment.service';


interface InvoiceDisplay {
  id: number;
  invoiceNumber: string;
  accountId: number;
  subscriptionId?: number;
  paymentMethodId?: number;
  amount: number;
  issuedDate?: Date | string;
  dueDate?: Date | string;
  paidDate?: Date | string;
  status: string;
  notes?: string;
  account?: any;
  subscription?: any;
  paymentMethod?: any;
}

interface PaymentMethodSelection {
  id: number;
  label: 'CHECK' | 'CARD' | 'ACH';
}


@Component({
  selector: 'app-payment-create',
  templateUrl: './payment-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaymentCreateComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  accounts: { id: number; name: string }[] = [];
  invoices: InvoiceDisplay[] = [];
  paymentMethods: Array<{ id: number; name: string }> = [];

  loadingAccounts = false;
  loadingInvoices = false;
  loadingPaymentMethods = false;

  // ============================================================================
  // PROPERTIES - Form Controls Cache (Performance Optimization)
  // ============================================================================
  accountIdControl?: AbstractControl | null;
  invoiceIdControl?: AbstractControl | null;

  private readonly paymentMethodMap: Record<number, PaymentMethodSelection> = {
    1: { id: 1, label: 'ACH' },
    2: { id: 2, label: 'CARD' },
    3: { id: 3, label: 'CHECK' },
  };

  // ============================================================================
  // PROPERTIES - Subscriptions & Cleanup
  // ============================================================================
  private subscriptions = new Subscription();
  private destroy$ = new Subject<void>();

  // ============================================================================
  // CONSTRUCTOR
  // ============================================================================
  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private notification: NzNotificationService,
    private invoiceService: InvoiceService,
    private accountService: AccountService,
    private paymentMethodService: PaymentMethodService,
    private paymentService: PaymentService,
    private cdr: ChangeDetectorRef
  ) {
    this.initializeForm();
    this.cacheFormControls();
  }

  // ============================================================================
  // LIFECYCLE HOOKS
  // ============================================================================

  ngOnInit(): void {
    this.setupReactiveFormHandlers();
    this.handleQueryParams();
    this.loadInitialData();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ============================================================================
  // PUBLIC METHODS - User Actions
  // ============================================================================

  cancel(): void {
    this.router.navigate(['/ic-group/subscriptions/list']);
  }

  createPayment(): void {
    if (this.form.invalid) {
      this.notification.error('Invalid form', 'Please complete all required fields.');
      return;
    }

    const invoiceId = this.form.value.invoiceId;
    const paymentMethodId = this.form.value.paymentMethodId;

    if (!invoiceId) {
      this.notification.error('Missing Invoice', 'Please select an invoice.');
      return;
    }

    if (!paymentMethodId) {
      this.notification.error('Payment Method Required', 'Please select a payment method.');
      return;
    }

    const selection = this.mapPaymentMethod(paymentMethodId);
    if (!selection) {
      this.notification.error('Payment Error', 'Unsupported payment method.');
      return;
    }

    this.checkInvoiceStatusBeforePayment(invoiceId, selection);
  }

  // ============================================================================
  // PUBLIC METHODS - Template Helpers
  // ============================================================================

  trackByAccountId(index: number, account: { id: number; name: string }): number {
    return account.id;
  }

  trackByInvoiceId(index: number, invoice: InvoiceDisplay): number {
    return invoice.id;
  }

  trackByPaymentMethodId(index: number, paymentMethod: { id: number; name: string }): number {
    return paymentMethod.id;
  }

  get selectedAccountId(): number | null {
    return this.accountIdControl?.value || null;
  }

  get selectedInvoiceId(): number | null {
    return this.invoiceIdControl?.value || null;
  }

  get selectedPaymentMethodId(): number | null {
    return this.form.get('paymentMethodId')?.value || null;
  }

  get isCreatePaymentDisabled(): boolean {
    return this.form.invalid;
  }

  getInvoiceDisplayLabel(invoice: InvoiceDisplay): string {
    return invoice.invoiceNumber || `Invoice #${invoice.id}`;
  }

  // ============================================================================
  // PRIVATE METHODS - Initialization
  // ============================================================================

  private initializeForm(): void {
    this.form = this.fb.group({
      accountId: [null, [Validators.required]],
      invoiceId: [null, Validators.required],
      paymentMethodId: [null, Validators.required],
      dueDate: [null, Validators.required],
      paymentDate: [null, Validators.required],
      amount: [{ value: null, disabled: true }, [Validators.required, Validators.min(0)]],
      transactionId: [null],
      notes: [null],
      status: ['Draft', Validators.required],
    });
  }

  private cacheFormControls(): void {
    this.accountIdControl = this.form.get('accountId');
    this.invoiceIdControl = this.form.get('invoiceId');
  }

  private handleQueryParams(): void {
    const qp = this.route.snapshot.queryParamMap;
    const invoiceId = qp.get('invoiceId');

    if (invoiceId) {
      this.invoiceIdControl?.patchValue(Number(invoiceId), { emitEvent: false });
      this.cdr.markForCheck();
    }
  }

  private loadInitialData(): void {
    // Use setTimeout to defer heavy operations and improve LCP
    setTimeout(() => {
      this.loadAccounts();
      this.loadPaymentMethods();
    }, 0);
  }

  // ============================================================================
  // PRIVATE METHODS - Reactive Form Handlers
  // ============================================================================

  private setupReactiveFormHandlers(): void {
    this.setupAccountSelectionHandler();
    this.setupInvoiceSelectionHandler();
    this.setupAccountClearHandler();
  }

  private setupAccountSelectionHandler(): void {
    const accountSubscription = this.accountIdControl?.valueChanges.pipe(
      startWith(null),
      distinctUntilChanged(),
      debounceTime(150),
      filter((accountId) => accountId !== null && accountId !== undefined),
      switchMap((accountId: number) => this.loadInvoicesForAccount(accountId))
    ).subscribe();

    if (accountSubscription) {
      this.subscriptions.add(accountSubscription);
    }
  }

  private loadInvoicesForAccount(accountId: number) {
    this.resetInvoiceSelection();
    this.loadingInvoices = true;
    this.cdr.markForCheck();

    return this.accountService.getInvoicesByAccountId(accountId).pipe(
      map((response) => {
        const invoicesData = response?.invoices || [];
        return invoicesData.map((inv: any) => this.mapInvoiceData(inv));
      }),
      tap((mappedInvoices) => {
        this.loadingInvoices = false;
        this.invoices = mappedInvoices;
        this.cdr.markForCheck();

        this.handleInvoicesLoaded(mappedInvoices);
      }),
      catchError((error) => {
        this.handleInvoiceLoadError(error);
        return of([]);
      })
    );
  }

  private resetInvoiceSelection(): void {
    this.invoices = [];
    this.invoiceIdControl?.patchValue(null, { emitEvent: false });
  }

  private handleInvoicesLoaded(mappedInvoices: InvoiceDisplay[]): void {
    if (mappedInvoices.length === 0) {
      this.notification.info('No Invoices', 'No invoices found for this client.');
      return;
    }

    // Auto-select if only one invoice
    if (mappedInvoices.length === 1) {
      setTimeout(() => {
        this.invoiceIdControl?.patchValue(mappedInvoices[0].id, { emitEvent: true });
        this.cdr.markForCheck();
      }, 0);
    }
  }

  private handleInvoiceLoadError(error: any): void {
    console.error('Error loading invoices:', error);
    this.loadingInvoices = false;
    this.invoices = [];
    this.cdr.markForCheck();
    this.notification.error('Error', 'Failed to load invoices for this account.');
  }

  private setupInvoiceSelectionHandler(): void {
    const invoiceSubscription = this.invoiceIdControl?.valueChanges.pipe(
      distinctUntilChanged(),
      debounceTime(100),
      filter((invoiceId) => invoiceId !== null && invoiceId !== undefined)
    ).subscribe((invoiceId: number) => {
      this.onInvoiceChange();
      this.cdr.markForCheck();
    });

    if (invoiceSubscription) {
      this.subscriptions.add(invoiceSubscription);
    }
  }

  private setupAccountClearHandler(): void {
    const accountClearSubscription = this.accountIdControl?.valueChanges.pipe(
      filter((accountId) => accountId === null || accountId === undefined)
    ).subscribe(() => {
      this.invoices = [];
      this.invoiceIdControl?.patchValue(null, { emitEvent: false });
      this.loadingInvoices = false;
      this.cdr.markForCheck();
    });

    if (accountClearSubscription) {
      this.subscriptions.add(accountClearSubscription);
    }
  }

  // ============================================================================
  // PRIVATE METHODS - Payment Processing
  // ============================================================================

  private checkInvoiceStatusBeforePayment(invoiceId: number, selection: PaymentMethodSelection): void {
    const selectedInvoice = this.invoices.find((inv) => inv.id === invoiceId);

    if (selectedInvoice) {
      if (this.isInvoiceAlreadyPaid(selectedInvoice)) {
        return;
      }
      this.proceedWithPayment(selection);
      return;
    }

    // If invoice not in cache, fetch it to check status
    this.fetchAndCheckInvoiceStatus(invoiceId, selection);
  }

  private isInvoiceAlreadyPaid(invoice: InvoiceDisplay): boolean {
    const status = (invoice.status || '').toLowerCase();
    if (status === 'paid') {
      this.notification.warning(
        'Invoice Already Paid',
        `Invoice ${invoice.invoiceNumber || `#${invoice.id}`} is already marked as paid.`
      );
      return true;
    }

    return false;
  }

  private proceedWithPayment(selection: PaymentMethodSelection): void {
    const invoiceId = this.form.value.invoiceId;
    if (!invoiceId) {
      this.notification.error('Missing Invoice', 'Please select an invoice.');
      return;
    }
    this.handleManualPaymentWithMethod(invoiceId, selection.id);
    
  }

  private fetchAndCheckInvoiceStatus(invoiceId: number, selection: PaymentMethodSelection): void {
    this.invoiceService.getInvoice(invoiceId, true).pipe(takeUntil(this.destroy$)).subscribe({
      next: (invoice) => {
        const status = (invoice?.status || '').toLowerCase();
        if (status === 'paid') {
          this.notification.warning(
            'Invoice Already Paid',
            `Invoice ${invoice.invoiceNumber || `#${invoiceId}`} is already marked as paid.`
          );
          return;
        }
        this.proceedWithPayment(selection);
      },
      error: (err) => {
        console.error('Error checking invoice status:', err);
        // If we can't check status, proceed anyway (backend will handle validation)
        this.proceedWithPayment(selection);
      },
    });
  }

  // Stripe and external payment provider flows have been removed.

  private handlePaymentError(err: any): void {
    const errorMessage = err.error?.message || err.message || 'Failed to process payment.';

    // Check if error indicates invoice is already paid
    if (errorMessage.toLowerCase().includes('already') && errorMessage.toLowerCase().includes('paid')) {
      this.notification.warning('Invoice Already Paid', errorMessage);
    } else {
      this.notification.error('Payment Error', errorMessage);
    }
  }

  private handleManualPaymentWithMethod(invoiceId: number, paymentMethodId: number): void {
    this.paymentService
      .createPaymentCheckout(invoiceId, paymentMethodId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response) => {
          const message =
            response?.message || 'Payment processed successfully. Invoice has been marked as paid.';
          this.notification.success('Payment Processed', message);
          this.router.navigate(['/ic-group/subscriptions/payment/list']);
        },
        error: (err) => {
          const errorMessage = err.error?.message || err.error?.details || err.message || 'Failed to create payment checkout.';
          this.notification.error('Payment Error', errorMessage);
        },
      });
  }

  // ============================================================================
  // PRIVATE METHODS - Data Loading
  // ============================================================================

  private loadAccounts(): void {
    this.loadingAccounts = true;
    this.cdr.markForCheck();

    const subscription = this.accountService.getClientAccountNames().pipe(
      tap(() => {
        this.loadingAccounts = false;
        this.cdr.markForCheck();
      }),
      catchError((error) => {
        this.handleAccountLoadError(error);
        return of([]);
      })
    ).subscribe({
      next: (res: { id: number; name: string }[]) => {
        this.accounts = res || [];
        this.cdr.markForCheck();
      },
    });

    this.subscriptions.add(subscription);
  }

  private handleAccountLoadError(error: any): void {
    console.error('Error loading accounts:', error);
    this.loadingAccounts = false;
    this.accounts = [];
    this.cdr.markForCheck();
  }

  private loadPaymentMethods(): void {
    this.loadingPaymentMethods = true;
    this.cdr.markForCheck();

    const subscription = this.invoiceService.getPaymentMethods().pipe(
      tap(() => {
        this.loadingPaymentMethods = false;
        this.cdr.markForCheck();
      }),
      catchError((error) => {
        this.handlePaymentMethodLoadError(error);
        return of([]);
      })
    ).subscribe({
      next: (res) => {
        this.paymentMethods = res || [];
        this.cdr.markForCheck();
      },
    });

    this.subscriptions.add(subscription);
  }

  private handlePaymentMethodLoadError(error: any): void {
    console.error('Error fetching payment methods:', error);
    this.loadingPaymentMethods = false;
    this.paymentMethods = [];
    this.cdr.markForCheck();
  }

  // ============================================================================
  // PRIVATE METHODS - Invoice Management
  // ============================================================================

  private onInvoiceChange(): void {
    const invoiceId = this.invoiceIdControl?.value;
    if (!invoiceId) {
      this.clearInvoiceFormFields();
      return;
    }

    const selectedInvoice = this.invoices.find((inv) => inv.id === invoiceId);
    if (selectedInvoice) {
      this.populateFormFromInvoice(selectedInvoice);
    } else {
      this.fetchInvoiceDetails(invoiceId);
    }
  }

  private clearInvoiceFormFields(): void {
    this.form.patchValue(
      {
        amount: null,
        paymentDate: null,
        dueDate: null,
        status: 'Draft',
        paymentMethodId: null,
        notes: null,
        transactionId: null,
      },
      { emitEvent: false }
    );
    this.cdr.markForCheck();
  }

  private populateFormFromInvoice(invoice: InvoiceDisplay): void {
    // Get paymentMethodId from multiple possible sources
    const paymentMethodId = invoice.paymentMethodId || 
                            invoice.paymentMethod?.id || 
                            (invoice as any).payment_method_id ||
                            (invoice as any).payment_method?.id ||
                            null;

    const updates: any = {
      amount: invoice.amount || (invoice as any).totalAmount || null,
      paymentDate: invoice.issuedDate ? new Date(invoice.issuedDate) : new Date(),
      dueDate: invoice.dueDate ? new Date(invoice.dueDate) : null,
      status: invoice.status || 'Draft',
      paymentMethodId: paymentMethodId,
      notes: invoice.notes || null,
      transactionId: null,
    };

    console.log('Populating form from invoice:', {
      invoiceId: invoice.id,
      paymentMethodId: paymentMethodId,
      invoicePaymentMethod: invoice.paymentMethod,
      updates
    });

    requestAnimationFrame(() => {
      this.form.patchValue(updates, { emitEvent: false });
      this.cdr.markForCheck();
    });
  }

  private fetchInvoiceDetails(invoiceId: number): void {
    const fallbackSubscription = this.invoiceService.getInvoice(invoiceId).subscribe({
      next: (inv: any) => {
        // Get paymentMethodId from multiple possible sources
        const paymentMethodId = inv?.paymentMethodId || 
                                inv?.payment_method_id ||
                                inv?.paymentMethod?.id ||
                                inv?.payment_method?.id ||
                                null;

        this.form.patchValue(
          {
            amount: inv?.amount ?? null,
            paymentDate: inv?.issuedDate || inv?.invoiceDate ? new Date(inv.issuedDate || inv.invoiceDate) : new Date(),
            dueDate: inv?.dueDate ? new Date(inv.dueDate) : null,
            status: inv?.status ?? 'Draft',
            paymentMethodId: paymentMethodId,
            notes: inv?.notes ?? null,
            transactionId: null,
          },
          { emitEvent: false }
        );
        this.cdr.markForCheck();
      },
      error: () => {
        this.notification.error('Error', 'Failed to load invoice details.');
        this.cdr.markForCheck();
      },
    });
    this.subscriptions.add(fallbackSubscription);
  }

  // ============================================================================
  // PRIVATE METHODS - Helpers & Utilities
  // ============================================================================

  private mapInvoiceData(inv: any): InvoiceDisplay {
    // Get paymentMethodId from invoice first, then from payment, then from paymentMethod object
    const paymentMethodId = inv.payment_method_id || 
                            inv.paymentMethodId || 
                            inv.payment?.payment_method_id ||
                            inv.payment?.paymentMethodId ||
                            inv.payment_method?.id ||
                            inv.paymentMethod?.id ||
                            null;
    
    // Get paymentMethod object from invoice first, then from payment
    const paymentMethod = inv.payment_method || 
                         inv.paymentMethod || 
                         inv.payment?.payment_method ||
                         inv.payment?.paymentMethod ||
                         null;

    return {
      id: inv.id,
      invoiceNumber: inv.invoice_number || inv.invoiceNumber || `Invoice #${inv.id}`,
      accountId: inv.account_id || inv.accountId,
      subscriptionId: inv.subscription_id || inv.subscriptionId,
      paymentMethodId: paymentMethodId,
      amount: inv.amount || 0,
      issuedDate: inv.issued_date || inv.issuedDate,
      dueDate: inv.due_date || inv.dueDate,
      paidDate: inv.paid_date || inv.paidDate,
      status: inv.status || 'Draft',
      notes: inv.notes,
      account: inv.account,
      subscription: inv.subscription,
      paymentMethod: paymentMethod,
    };
  }

  private mapPaymentMethod(paymentMethodId: number | null | undefined): PaymentMethodSelection | null {
    if (paymentMethodId == null) {
      return null;
    }
    
    // First try the hardcoded map (for backward compatibility)
    if (this.paymentMethodMap[paymentMethodId]) {
      return this.paymentMethodMap[paymentMethodId];
    }
    
    // If not in hardcoded map, check if payment method exists in loaded payment methods
    // and create a selection dynamically
    const paymentMethod = this.paymentMethods.find(pm => pm.id === paymentMethodId);
    if (paymentMethod) {
      // Map payment method name to label format
      const nameUpper = paymentMethod.name.toUpperCase();
      let label: 'CHECK' | 'CARD' | 'ACH' = 'CHECK'; // default
      
      if (nameUpper.includes('ACH')) {
        label = 'ACH';
      } else if (nameUpper.includes('CARD') || nameUpper.includes('CREDIT')) {
        label = 'CARD';
      } else if (nameUpper.includes('CHECK')) {
        label = 'CHECK';
      }
      
      return { id: paymentMethodId, label };
    }
    
    // If payment method not found in loaded list, still allow it (backend will validate)
    // Default to CHECK for manual payments
    return { id: paymentMethodId, label: 'CHECK' };
  }
}

