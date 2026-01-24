import { HttpClient, HttpParams } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { CondOperator, RequestQueryBuilder } from "@dataui/crud-request";
import { plainToClass } from "class-transformer";
import { BaseCrudHttpService } from "../shared/services/base.service";
import { Assert } from "../utilities/assert";
import { NzTableSearch, NzTableData } from "../utilities/nz-table.adapter";
import * as urls from "../utilities/urls";
import { Plan, PlanSearch } from "../models/plan";
import { Observable, of } from "rxjs";
import { map, catchError } from "rxjs/operators";
import { environment } from "../../environments/environment";

@Injectable()
export class PlansService extends BaseCrudHttpService<PlanSearch, Plan> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.PlanUrls.base);
    }

    transformFn: (value: unknown) => Plan = (value: unknown) => plainToClass(Plan, value);
    
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<PlanSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<PlanSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.STARTS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        return qb;
    };

    /**
     * Get plans from the /plan endpoint
     * @param accountId Optional account ID to filter plans. Uses query parameter /plan?accountId=...
     * @returns Observable of NzTableData containing the plans
     */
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

        return this.httpClient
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
                    const transformedData = plansArray.map((item: any) => this.transformFn(item));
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

    deletePlan(planId: number): Observable<void> {
        return this.httpClient.delete<void>(`${environment.baseUrl}/plan/${planId}`).pipe(
            map((response: any) => {
                console.log('Plan deletion response:', response);
                return response;
            }),
            catchError((error) => {
                console.error('Error deleting plan:', error);
                throw error;
            })
        );
    }

    updatePlan(planId: number, plan: Partial<Plan>): Observable<Plan> {
        return this.httpClient.put<Plan>(`${environment.baseUrl}/plan/${planId}`, plan).pipe(
            map((response: any) => {
                console.log('Plan update response:', response);
                return this.transformFn(response);
            }),
            catchError((error) => {
                console.error('Error updating plan:', error);
                throw error;

            })
        );
    }


    createPlan(plan: Plan, accountId: number): Observable<Plan> {
        // Validate accountId
        if (!accountId || accountId <= 0) {
            throw new Error('Invalid accountId provided for plan creation');
        }
        
        // Prepare plan data for backend (include accountId in body)
        const planData = {
            name: plan.name,
            price: plan.price,
            description: plan.description || '',
            status: plan.status || 'active',
            accountId: accountId,
        };
        
        console.log('Creating plan with accountId:', accountId, 'planData:', planData);
        
        return this.httpClient.post<any>(
          `${environment.baseUrl}/plan`,
          planData
        ).pipe(
            map((response: any) => {
                console.log('Plan creation response:', response);
                // Transform the response to match Plan model
                const transformedPlan = this.transformFn(response);
                console.log('Transformed plan:', transformedPlan);
                return transformedPlan;
            }),
            catchError((error) => {
                console.error('Error creating plan:', error);
                console.error('Error details:', {
                    status: error?.status,
                    statusText: error?.statusText,
                    message: error?.message,
                    error: error?.error
                });
                // Re-throw the error so the component can handle it
                throw error;
            })
        );
      }
      
}