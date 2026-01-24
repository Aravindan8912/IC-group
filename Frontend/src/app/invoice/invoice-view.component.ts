import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from "@angular/core";
import { InvoiceService } from "./invoice.service";
import { NumberHelper } from "../utilities/number.helper";
import { ActivatedRoute, Router } from "@angular/router";
import { InvoiceApiData } from "./invoice.service";
import { Subject, of } from 'rxjs';
import { takeUntil, switchMap, map } from 'rxjs/operators';
import { AuthService } from "../auth/auth.service";
import { AccountTypeId } from "../models/helpers/account-type.helper";

@Component({
    selector: 'app-invoice-view',
    templateUrl: './invoice-view.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceViewComponent implements OnInit, OnDestroy {
    invoiceId: number;
    invoice: InvoiceApiData | null = null;

    private destroy$ = new Subject<void>();

    constructor(
        private activatedRoute: ActivatedRoute,
        private invoiceService: InvoiceService,
        private router: Router,
        private cdr: ChangeDetectorRef,
        private authService: AuthService
    ) {
        // Check both route params and query params for invoiceId
        const routeParam = this.activatedRoute.snapshot.params['invoiceId'] || this.activatedRoute.snapshot.params['id'];
        const queryParam = this.activatedRoute.snapshot.queryParams['invoiceId'];
        this.invoiceId = NumberHelper.toNumber(routeParam || queryParam) || 0;
    }

    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    ngOnInit(): void {
        // Watch for changes in both route params and query params
        this.activatedRoute.params
            .pipe(
                switchMap(params => {
                    const routeParam = params['invoiceId'] || params['id'];
                    return this.activatedRoute.queryParams.pipe(
                        map(queryParams => {
                            return NumberHelper.toNumber(routeParam || queryParams['invoiceId']) || 0;
                        })
                    );
                }),
                switchMap(invoiceId => {
                    this.invoiceId = invoiceId;
                    if (invoiceId) {
                        return this.invoiceService.getInvoice(invoiceId);
                    }
                    return of(null);
                }),
                takeUntil(this.destroy$)
            )
            .subscribe((invoice: InvoiceApiData | any) => {
                if (invoice) {
                    // Normalize invoice data to handle both camelCase and snake_case formats
                    // Also handle invoiceDate vs issuedDate field names
                    this.invoice = {
                        ...invoice,
                        issuedDate: invoice.issuedDate || invoice.invoiceDate || invoice.issued_date,
                        dueDate: invoice.dueDate || invoice.due_date,
                        invoiceNumber: invoice.invoiceNumber || invoice.invoice_number,
                        account: invoice.account || { name: invoice.account?.name || invoice.account_id || 'N/A' }
                    } as InvoiceApiData;
                    this.cdr.markForCheck();
                }
            });
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    editInvoice(): void {
        this.router.navigate(['/ic-group/subscriptions/invoice/edit', this.invoiceId]);
    }
}