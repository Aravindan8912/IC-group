import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { SurveySearch } from '../models/survey';
import { SvaService, Survey } from './sva.service';
import { AuthService } from '../auth/auth.service';

@Component({
    selector: 'app-sva-list',
    templateUrl: './sva-list.component.html',
})
export class SvaListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'SvaList';
    tableSearch!: NzTableSearch<SurveySearch>;
    tableData: NzTableData<Survey> = new NzTableData<Survey>();
    accountId: number;
    userId: string;
    canEditPage = false;
    recordTypes = [
        { label: 'Pending', value: 'pending' },
        { label: 'In Progress', value: 'in_progress' },
        { label: 'Completed', value: 'completed' },
        { label: 'All', value: 'all' },
    ];

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private authService: AuthService,
        private service: SvaService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[SvaListComponent.SEARCH_STATE_KEY] || {};
        });
        this.accountId = Number(this.authService.getAccountId()) || 0;
        const currentUserId = this.authService.getUserId();
        this.userId = currentUserId ? currentUserId.toString() : '';
        this.tableSearch = new NzTableSearch<SurveySearch>(new SurveySearch(), 'name');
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
        this.tableSearch = new NzTableSearch<SurveySearch>(new SurveySearch(), 'name');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.schoolId = this.accountId.toString();

        this.service.getSurveysBySchool(this.accountId.toString()).subscribe({
            next: response => {
                let surveys = response.data || [];

                if (this.tableSearch.search.records !== 'all') {
                    const filterStatus = this.tableSearch.search.records.toUpperCase();
                    surveys = surveys.filter(s => {
                        // Get the original status from survey object (before display formatting)
                        const originalStatus = (s.status || 'PENDING').toUpperCase();
                        // Normalize status values (COMPLETE -> COMPLETED)
                        let normalizedStatus = originalStatus;
                        if (normalizedStatus === 'COMPLETE') {
                            normalizedStatus = 'COMPLETED';
                        }
                        
                        // Compare with filter status
                        if (filterStatus === 'PENDING') {
                            return normalizedStatus === 'PENDING' || !normalizedStatus || normalizedStatus === '';
                        } else if (filterStatus === 'IN_PROGRESS') {
                            return normalizedStatus === 'IN_PROGRESS';
                        } else if (filterStatus === 'COMPLETED') {
                            return normalizedStatus === 'COMPLETED';
                        }
                        return true;
                    });
                }

                if (Assert.isNotEmptyString(this.tableSearch.search.value)) {
                    const searchValue = this.tableSearch.search.value.trim().toLowerCase();
                    const field = this.tableSearch.search.field;
                    surveys = surveys.filter(s => {
                        const fieldValue =
                            field === 'name' ? s.name : field === 'schoolName' ? s.schoolName : field === 'status' ? s.status : '';
                        if (this.tableSearch.search.isLetterSearch) {
                            return String(fieldValue || '')
                                .toLowerCase()
                                .startsWith(searchValue);
                        } else {
                            return String(fieldValue || '')
                                .toLowerCase()
                                .includes(searchValue);
                        }
                    });
                }

                surveys.sort((a, b) => {
                    const field = this.tableSearch.sortField as keyof Survey;
                    const aVal = String(a[field] || '').toLowerCase();
                    const bVal = String(b[field] || '').toLowerCase();
                    const direction = this.tableSearch.sortDirection === 'DESC' ? -1 : 1;
                    return aVal.localeCompare(bVal) * direction;
                });

                this.tableData = NzTableData.create(surveys);
                this.store.dispatch(new AddSearchState(SvaListComponent.SEARCH_STATE_KEY, this.tableSearch));
            },
            error: error => {
                this.tableData = NzTableData.create([]);
                this.message.error('Failed to load surveys', 'Please try again later');
            },
        });
    }

    onCreateClicked(): void {
        this.router.navigate(['../create'], { relativeTo: this.activatedRoute });
    }

    onViewSurvey(row: Survey): void {
        this.router.navigate(['../overview', row.id], { relativeTo: this.activatedRoute });
    }

    onEditClicked(row: Survey): void {
        this.router.navigate(['../create'], { relativeTo: this.activatedRoute, queryParams: { id: row.id, mode: 'edit' } });
    }

    onDeactivateClicked(row: Survey): void {
        this.service.deleteSurvey(row.id).subscribe({
            next: () => {
                this.message.success('Survey deactivated successfully', '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
            error: () => {
                this.message.error('Failed to deactivate survey', '', {
                    nzKey: 'key',
                });
            },
        });
    }

    getStatusColor(status: string): string {
        switch (status?.toLowerCase()) {
            case 'pending':
                return 'orange';
            case 'in_progress':
                return 'blue';
            case 'completed':
                return 'green';
            case 'cancelled':
                return 'red';
            default:
                return 'default';
        }
    }

    getDisplayStatus(survey: Survey): string {
        if (!survey) {
            return 'PENDING';
        }

        // Use the user-specific status directly from the API response
        // The backend now returns user-specific status for each survey
        const serverStatus = (survey.status || 'PENDING').toUpperCase();
        
        // Map backend status values to display values
        let displayStatus = serverStatus;
        if (serverStatus === 'COMPLETE') {
            displayStatus = 'COMPLETED';
        }
        
        // Replace underscores with spaces for display (same as overview page)
        return displayStatus.replace(/_/g, ' ') || 'PENDING';
    }

    getStatusStyles(survey: Survey): { [key: string]: string } {
        if (!survey) {
            return { 'background-color': '#fef3c7', color: '#92400e' };
        }
        
        // Get the original status (before formatting) to match overview page colors
        const originalStatus = (survey.status || 'PENDING').toUpperCase();
        const normalizedStatus = originalStatus === 'COMPLETE' ? 'COMPLETED' : originalStatus;
        
        // Match overview page badge colors exactly
        if (normalizedStatus === 'COMPLETED') {
            return { 'background-color': '#d1fae5', color: '#047857' };
        }
        if (normalizedStatus === 'IN_PROGRESS') {
            return { 'background-color': '#fed7aa', color: '#c2410c' };
        }
        // Default for PENDING or any other status
        return { 'background-color': '#fef3c7', color: '#92400e' };
    }
}
