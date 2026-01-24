import { Injectable, OnDestroy } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, Subject } from 'rxjs';
import { map, catchError, takeUntil } from 'rxjs/operators';
import { plainToClass } from 'class-transformer';
import { environment } from '../../environments/environment';
import { SubscriptionModel, SubscriptionSearch } from '../models/subscription.model';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { Assert } from '../utilities/assert';
import { NzTableSearch, NzTableData } from '../utilities/nz-table.adapter';
import { Plan } from '../models/plan';

@Injectable({ providedIn: 'root' })
export class SubscriptionService extends BaseCrudHttpService<SubscriptionSearch, SubscriptionModel> implements OnDestroy {
    private readonly planUrl = `${environment.baseUrl}/plan`;
    private readonly paymentMethodUrl = `${environment.baseUrl}/payment-method`;
    private readonly destroy$ = new Subject<void>();
    private readonly subscriptionUpdateSubject$ = new Subject<SubscriptionModel>();
    
    constructor(
        private http: HttpClient
    ) {
        super(http, `${environment.baseUrl}/subscription`);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }


    /**
     * Observable for real-time subscription updates
     */
    get subscriptionUpdates$(): Observable<SubscriptionModel> {
        return this.subscriptionUpdateSubject$.asObservable();
    }


    transformFn: (value: unknown) => SubscriptionModel = (value: unknown) => value as SubscriptionModel;
    
    override getAll(tableSearch: NzTableSearch<SubscriptionSearch>): Observable<NzTableData<SubscriptionModel>> {
        // Map sort field before calling base class
        // If sorting by 'name', map to 'a.name' (account name with alias)
        if (tableSearch.sortField === 'name') {
            const mappedTableSearch = new NzTableSearch<SubscriptionSearch>(
                tableSearch.search,
                'a.name', // Map to account name with alias
                tableSearch.sortDirection,
                tableSearch.pageSize
            );
            mappedTableSearch.pageIndex = tableSearch.pageIndex;
            return super.getAll(mappedTableSearch);
        }
        return super.getAll(tableSearch);
    }

    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<SubscriptionSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<SubscriptionSearch>
    ) => {
        // Add search filter - use alias format that matches backend controller configuration
        // Backend uses aliases: 'a' for account, 'p' for plan
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            const searchField = tableSearch.search.field === 'plan' ? 'p.name' : 'a.name';
            qb.setFilter({
                field: searchField,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }

        // Add status filter if not 'all'
        if (tableSearch.search.records && tableSearch.search.records !== 'all') {
            qb.setFilter({
                field: 'status',
                operator: CondOperator.EQUALS,
                value: tableSearch.search.records,
            });
        }

        // Add accountId filter if set
        if (tableSearch.search.accountId && Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({
                field: 'accountId',
                operator: CondOperator.EQUALS,
                value: tableSearch.search.accountId,
            });
        }

        return qb;
    };


    getByAccount(accountId: number, params?: Record<string, any>): Observable<{ data: SubscriptionModel[]; count?: number } | SubscriptionModel[]> {
        const tableSearch = new NzTableSearch<SubscriptionSearch>(new SubscriptionSearch(), 'id');
        tableSearch.search.accountId = accountId;
        if (params?.['page']) tableSearch.pageIndex = params['page'];
        if (params?.['limit']) tableSearch.pageSize = params['limit'];
        return this.getAll(tableSearch).pipe(map(tableData => ({
            data: tableData.data,
            count: tableData.total
        })));
    }

   getPlans(accountId?: number): Observable<NzTableData<Plan>> {
       // Backend only supports query parameter, not path parameter
       const url = `${environment.baseUrl}/plan`;
       let params = new HttpParams();
       
       // Ensure accountId is a valid positive number before adding as query parameter
       const accountIdNum = typeof accountId === 'number' ? accountId : (accountId ? Number(accountId) : null);
       
       if (accountIdNum !== null && accountIdNum !== undefined && !isNaN(accountIdNum) && accountIdNum > 0) {
           params = params.set('accountId', accountIdNum.toString());
       }
       
       console.log('Fetching plans from:', url, 'with params:', params.toString());

       return this.http
           .get<any>(url, { params })
           .pipe(
               map((response: any) => {
                   console.log('Plans API response:', response);
                   
                   // Handle different response formats:
                   // 1. Direct array: [Plan, Plan, ...]
                   // 2. Object with data property: { data: [Plan, Plan, ...] }
                   let plansArray: any[] = [];
                   
                   if (Array.isArray(response)) {
                       plansArray = response;
                   } else if (response && Array.isArray(response.data)) {
                       plansArray = response.data;
                   } else if (response && response.data) {
                       // Handle case where data might be a single object
                       plansArray = [response.data];
                   } else {
                       console.warn('Unexpected response format:', response);
                       plansArray = [];
                   }

                   // Transform the response array into NzTableData format
                   // Use plainToClass for Plan transformation (not SubscriptionModel transformFn)
                   const transformedData = plansArray.map((item: any) => plainToClass(Plan, item));
                   console.log('Transformed plans:', transformedData);
                   
                   return NzTableData.create(transformedData);
               }),
               catchError((error) => {
                   // Log detailed error information
                   console.error('Error fetching plans:', error);
                   console.error('Error details:', {
                       status: error?.status,
                       statusText: error?.statusText,
                       message: error?.message,
                       error: error?.error
                   });
                   
                   // Return empty NzTableData on error
                   return of(new NzTableData<Plan>());
               })
           );
   }

    getPaymentMethods(params?: Record<string, any>): Observable<{ data: any[]; count?: number } | any[]> {
        return this.http.get<any[] | { data: any[]; count?: number }>(this.paymentMethodUrl, { params: params as any });
    }

    // Alias for get method to maintain compatibility
    getOne(id: number, params?: Record<string, any>): Observable<SubscriptionModel> {
        return this.get(id);
    }

    override update(id: number, payload: SubscriptionModel): Observable<SubscriptionModel> {
        return this.http.put<SubscriptionModel>(`${environment.baseUrl}/subscription/${id}`, payload).pipe(
            map(data => this.transformFn(data))
        );
    }

    override create(payload: SubscriptionModel): Observable<SubscriptionModel> {
        return this.http.post<any>(`${environment.baseUrl}/subscription/create-manual`, payload).pipe(
            map(response => {
                // Handle different response formats
                // 1. Direct object: { id, accountId, ... }
                // 2. Wrapped in data: { data: { id, accountId, ... } }
                const data = response?.data || response;
                if (!data) {
                    throw new Error('Invalid response format: response is empty');
                }
                return this.transformFn(data);
            })
        );
    }


}
