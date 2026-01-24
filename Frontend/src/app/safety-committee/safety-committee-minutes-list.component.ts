import { Component, OnInit } from '@angular/core';
import { SafetyCommitteeMinute, SafetyCommitteeMinuteSearch } from '../models/safety-committee-minute';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { SafetyCommitteeMinuteService } from './safety-committee-minute.service';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Store } from '@ngxs/store';
import { Assert } from '../utilities/assert';
import { AddSearchState } from '../shared/states/search.state';
import { DateTimeHelper } from '../utilities/date-time.helper';

@Component({
    templateUrl: './safety-committee-minutes-list.component.html',
})
export class SafetyCommitteeMinutesListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'SafetyCommitteeList';
    tableSearch!: NzTableSearch<SafetyCommitteeMinuteSearch>;
    tableData: NzTableData<SafetyCommitteeMinute> = new NzTableData<SafetyCommitteeMinute>();
    presetRanges = DateTimeHelper.presetRanges;
    private accountId!: number;

    constructor(
        private store: Store,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: SafetyCommitteeMinuteService,
        private message: NzNotificationService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[SafetyCommitteeMinutesListComponent.SEARCH_STATE_KEY] || {};
        });
        this.tableSearch = new NzTableSearch<SafetyCommitteeMinuteSearch>(new SafetyCommitteeMinuteSearch(), 'meetingDate', 'DESC');
        if (Assert.isNotEmptyObject(tableSearchFromState)) {
            this.tableSearch = Object.assign(this.tableSearch, tableSearchFromState);
        }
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

    onDateChange(dateRange: Date[]): void {
        this.tableSearch.search.meetingDateRange = DateTimeHelper.setDayDuration(dateRange);
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<SafetyCommitteeMinuteSearch>(new SafetyCommitteeMinuteSearch(), 'meetingDate', 'DESC');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAll(this.tableSearch).subscribe((data: NzTableData<SafetyCommitteeMinute>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(SafetyCommitteeMinutesListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    addEditMinute(minute: SafetyCommitteeMinute | null = null): void {
        this.router.navigate(['../', ...(minute ? ['edit', minute.id] : ['add'])], { relativeTo: this.activatedRoute });
    }

    viewMinute(minute: SafetyCommitteeMinute): void {
        this.router.navigate(['../view', minute.id], { relativeTo: this.activatedRoute });
    }

    deactivateMinute(minute: SafetyCommitteeMinute) {
        this.service.delete(minute.id).subscribe({
            next: () => {
                this.message.success(Messages.safetyCommitteeMinuteDeactivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    activateMinute(minute: SafetyCommitteeMinute) {
        this.service.restore(minute.id).subscribe({
            next: () => {
                this.message.success(Messages.safetyCommitteeMinuteActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }
}
