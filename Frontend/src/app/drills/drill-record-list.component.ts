import { Component, OnInit } from '@angular/core';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { DrillRecord, DrillRecordSearch } from '../models/drill-record';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { DrillRecordService } from './drill-record.service';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Store } from '@ngxs/store';
import { Assert } from '../utilities/assert';
import { AddSearchState } from '../shared/states/search.state';

@Component({
    templateUrl: './drill-record-list.component.html',
})
export class DrillRecordsListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'DrillRecordList';
    tableSearch!: NzTableSearch<DrillRecordSearch>;
    tableData: NzTableData<DrillRecord> = new NzTableData<DrillRecord>();
    presetRanges = DateTimeHelper.presetRanges;
    private accountId!: number;

    constructor(
        private store: Store,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: DrillRecordService,
        private message: NzNotificationService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[DrillRecordsListComponent.SEARCH_STATE_KEY] || {};
        });
        this.tableSearch = new NzTableSearch<DrillRecordSearch>(new DrillRecordSearch(), 'completedDate', 'DESC');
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
        this.tableSearch.search.completedDateRange = DateTimeHelper.setDayDuration(dateRange);
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<DrillRecordSearch>(new DrillRecordSearch(), 'completedDate', 'DESC');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAll(this.tableSearch).subscribe((data: NzTableData<DrillRecord>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(DrillRecordsListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    addEditDrill(drill: DrillRecord | null = null): void {
        this.router.navigate(['../', ...(drill ? ['edit', drill.id] : ['add'])], { relativeTo: this.activatedRoute });
    }

    deactivateDrill(drill: DrillRecord) {
        this.service.delete(drill.id).subscribe({
            next: () => {
                this.message.success(Messages.drillRecordMinuteDeactivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    activateDrill(drill: DrillRecord) {
        this.service.restore(drill.id).subscribe({
            next: () => {
                this.message.success(Messages.drillRecordMinuteActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    viewDrill(drill: DrillRecord): void {
        this.router.navigate(['../view', drill.id], { relativeTo: this.activatedRoute });
    }
}
