import { Component, OnInit, ChangeDetectorRef } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { Store } from "@ngxs/store";
import { NzNotificationService } from "ng-zorro-antd/notification";
import { AddSearchState } from "../shared/states/search.state";
import { Assert } from "../utilities/assert";
import { PlansService } from "./plans.service";
import { NzTableData, NzTableSearch, INzTableSearch } from "../utilities/nz-table.adapter";
import { PlanSearch } from "../models/plan";
import { Plan } from "../models/plan";
import { NumberHelper } from "../utilities/number.helper";

@Component({
    templateUrl: './plans-list.component.html',
})
export class PlansListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'PlansList';
    tableSearch!: NzTableSearch<PlanSearch>;
    tableData: NzTableData<Plan> = new NzTableData<Plan>();
    accountId: number;
    canEditPage = false;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private plansService: PlansService,
        private message: NzNotificationService,
        private cdr: ChangeDetectorRef
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[PlansListComponent.SEARCH_STATE_KEY] || {};
        });
        // Extract clientId from route: /clients/:clientId/plans/list
        // Try multiple ways to get the clientId parameter
        let clientId = 0;
        
        // Try paramMap first (most reliable)
        const paramMapValue = this.activatedRoute.snapshot.paramMap.get('clientId') ||
                             this.activatedRoute.snapshot.parent?.paramMap.get('clientId') ||
                             this.activatedRoute.snapshot.parent?.parent?.paramMap.get('clientId');
        
        // Fallback to params
        const routeParams = this.activatedRoute.snapshot.params;
        const parentParams = this.activatedRoute.snapshot.parent?.params;
        const parentParentParams = this.activatedRoute.snapshot.parent?.parent?.params;
        
        clientId = NumberHelper.toNumber(
            paramMapValue || 
            routeParams['clientId'] || 
            parentParams?.['clientId'] || 
            parentParentParams?.['clientId'] || 
            0
        );
        
        console.log('Route params extraction:', {
            paramMapValue,
            routeParams,
            parentParams,
            parentParentParams,
            extractedClientId: clientId,
            fullRoute: this.activatedRoute.snapshot.routeConfig?.path
        });
        
        this.accountId = clientId; // Use clientId as accountId for filtering plans
        this.tableSearch = new NzTableSearch<PlanSearch>(new PlanSearch(), 'name');
        if (Assert.isNotEmptyObject(tableSearchFromState)) {
            this.tableSearch = Object.assign(this.tableSearch, tableSearchFromState);
        }
        this.canEditPage = true;
    }

    ngOnInit(): void {
        this.refresh();
    }

    onSortOrderChange(sortField: string, sortOrder: string | null): void {
        this.tableSearch.setSort(sortField, sortOrder);
        this.refresh();
    }

    onSearchClicked(): void {
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<PlanSearch>(new PlanSearch(), 'name');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.plansService.getPlans(this.accountId).subscribe((data: NzTableData<Plan>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(PlansListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }


    onCreateClicked(): void {
        this.router.navigate(['../add'], { relativeTo: this.activatedRoute });
    }

    onEditClicked(row: Plan): void {
        
        this.router.navigate(['../edit', row.id], { relativeTo: this.activatedRoute }).catch((error) => {
            console.error('Navigation error:', error);
            const parentRoute = this.activatedRoute.parent;
            if (parentRoute) {
                this.router.navigate(['edit', row.id], { relativeTo: parentRoute });
            }
        });
    }

    onDeactivateClicked(row: Plan): void {
        this.plansService.deletePlan(row.id).subscribe({
            next: () => {
                this.message.success('Plan deleted successfully', '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
            error: (error) => {
                console.error('Delete plan error:', error);
                const errorMessage = error?.error?.message || 
                                   error?.error?.error || 
                                   'Failed to delete plan. It may be in use by active subscriptions.';
                this.message.error('Delete Failed', errorMessage, {
                    nzKey: 'key',
                });
            },
        });
    }
}