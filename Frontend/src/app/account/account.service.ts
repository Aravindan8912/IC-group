import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { Account, AccountSearch } from '../models/account';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, finalize, map, shareReplay, tap } from 'rxjs/operators';
import { IFilePathDto } from '../models/file';
import { OnboardingStatus, OnboardingStatusKey } from '../models/types/onboarding-status.type';
import { DisplayTerms } from '../models/types/display-terms.type';

@Injectable({
    providedIn: 'root',
})
export class AccountService extends BaseCrudHttpService<AccountSearch, Account> {
    private readonly accountNamesSubject = new BehaviorSubject<Account[] | null>(null);
    private accountNamesRequest$?: Observable<Account[]>;
    private readonly clientAccountNamesSubject = new BehaviorSubject<Account[] | null>(null);
    private clientAccountNamesRequest$?: Observable<Account[]>;

    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.AccountUrls.base);
    }

    transformFn: (value: unknown) => Account = (value: unknown) => plainToClass(Account, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<AccountSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<AccountSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.STARTS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isNotNull(tableSearch.search.parentAccountId)) {
            qb.setFilter({ field: 'parentAccountId', operator: CondOperator.EQUALS, value: tableSearch.search.parentAccountId });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountTypeId)) {
            qb.setFilter({ field: 'accountTypeId', operator: CondOperator.EQUALS, value: tableSearch.search.accountTypeId });
        }
        if (Assert.isNotEmptyArray(tableSearch.search.accountTypeIds)) {
            qb.setFilter({ field: 'accountTypeId', operator: CondOperator.IN, value: tableSearch.search.accountTypeIds });
        }
        if (Assert.isNotEmptyArray(tableSearch.search.accountIds)) {
            qb.setFilter({ field: 'id', operator: CondOperator.IN, value: tableSearch.search.accountIds });
        }
        return qb;
    };

    getAllDistricts(): Observable<Account[]> {
        return this.httpClient
            .get<Account[]>(`${urls.AccountUrls.base}/get-all-districts`)
            .pipe(map(districtAccounts => districtAccounts.map(da => plainToClass(Account, da))));
    }

    getAccountName(id: number): Observable<string> {
        return this.httpClient.get<Account>(`${urls.AccountUrls.base}/get-account-name/${id}`).pipe(map(a => a.name || ''));
    }

    getAllAccountName(forceRefresh = false): Observable<Account[]> {
        if (forceRefresh) {
            this.accountNamesSubject.next(null);
        }

        const cached = this.accountNamesSubject.value;
        if (cached && !forceRefresh) {
            return of(cached);
        }

        if (!this.accountNamesRequest$) {
            const tableSearch = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
            this.accountNamesRequest$ = this.getAllAtOnce(tableSearch).pipe(
                map(td => td.data),
                tap(accounts => this.accountNamesSubject.next(accounts)),
                catchError(() => {
                    this.accountNamesSubject.next([]);
                    return of([] as Account[]);
                }),
                finalize(() => {
                    this.accountNamesRequest$ = undefined;
                }),
                shareReplay({ bufferSize: 1, refCount: true })
            );
        }

        return this.accountNamesRequest$;
    }

    getClientAccountNames(forceRefresh = false): Observable<Account[]> {
        if (forceRefresh) {
            this.clientAccountNamesSubject.next(null);
        }

        const cached = this.clientAccountNamesSubject.value;
        if (cached && !forceRefresh) {
            return of(cached);
        }

        if (!this.clientAccountNamesRequest$) {
            this.clientAccountNamesRequest$ = this.httpClient
                .get<{ id: number; name: string }[]>(urls.AccountUrls.clientAccountNames)
                .pipe(
                    map(accounts => accounts.map(account => plainToClass(Account, account))),
                    tap(accounts => this.clientAccountNamesSubject.next(accounts)),
                    catchError(() => {
                        this.clientAccountNamesSubject.next([]);
                        return of([] as Account[]);
                    }),
                    finalize(() => {
                        this.clientAccountNamesRequest$ = undefined;
                    }),
                    shareReplay({ bufferSize: 1, refCount: true })
                );
        }

        return this.clientAccountNamesRequest$;
    }

    validate(accounts: Account[]): Observable<Account[]> {
        return this.httpClient
            .post<Account[]>(`${urls.AccountUrls.base}/validate`, accounts)
            .pipe(map(validatedAccounts => validatedAccounts.map(da => plainToClass(Account, da))));
    }

    import(accounts: Account[]): Observable<Account[]> {
        return this.httpClient
            .post<Account[]>(`${urls.AccountUrls.base}/import`, accounts)
            .pipe(map(importedAccounts => importedAccounts.map(da => plainToClass(Account, da))));
    }

    deleteAddressPhoto(filePath: IFilePathDto): Observable<boolean> {
        return this.httpClient.post<boolean>(`${urls.AccountUrls.deleteAddressPhoto}`, filePath);
    }

    updateStatus(accountId: number, key: OnboardingStatusKey): Observable<OnboardingStatus> {
        return this.httpClient.post<OnboardingStatus>(`${urls.AccountUrls.updateStatus}/${accountId}`, { key: key });
    }

    updateDisplayTerms(accountId: number, displayTerms: Partial<DisplayTerms>): Observable<DisplayTerms> {
        return this.httpClient.post<DisplayTerms>(`${urls.AccountUrls.updateDisplayTerms}/${accountId}`, displayTerms);
    }

    /**
     * Get invoices by account ID
     * @param accountId - Account ID
     * @returns Observable with invoices data
     */
    getInvoicesByAccountId(accountId: number): Observable<{ accountId: number; invoices: any[]; totalInvoices: number }> {
        // Add cache-busting timestamp
        const httpParams = new HttpParams().set('_', Date.now().toString());
        
        // Add cache-busting headers
        const noCacheHeaders = new HttpHeaders({
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
        });
        
        return this.httpClient.get<{ accountId: number; invoices: any[]; totalInvoices: number }>(
            `${urls.AccountUrls.base}/${accountId}/invoices`,
            {
                params: httpParams,
                headers: noCacheHeaders
            }
        );
    }


    /**
     * Get signed URL for contract PDF download
     * @param accountId - Account ID
     * @returns Observable with signed URL (string or object with url/path property)
     */
    getContractPdf(accountId: number): Observable<string> {
        const url = urls.AccountUrls.getContractPdf(accountId);
        
        return this.httpClient.get<string | { url: string } | { path: string }>(url).pipe(
            map(response => {
                // Handle string response
                if (typeof response === 'string') {
                    return response;
                }
                
                // Handle object with url property
                if (response && typeof response === 'object' && 'url' in response) {
                    return (response as { url: string }).url;
                }
                
                // Handle object with path property (like IFilePathDto)
                if (response && typeof response === 'object' && 'path' in response) {
                    return (response as { path: string }).path;
                }
                
                return '';
            }),
            catchError(error => {
                // Silently handle errors - return error so component can handle it
                // The component will handle 404s silently without showing toasts
                return throwError(() => error);
            })
        );
    }

    /**
     * Soft delete contract PDF
     * @param accountId - Account ID
     * @returns Observable with response (void or boolean)
     */
    deleteContractPdf(accountId: number): Observable<any> {
        return this.httpClient.delete(urls.AccountUrls.deleteContractPdf(accountId));
    }
}