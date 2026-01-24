import { Component, OnInit } from '@angular/core';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { Training, TrainingSearch } from '../models/training';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { TrainingService } from './training.service';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Store } from '@ngxs/store';
import { Assert } from '../utilities/assert';
import { AddSearchState } from '../shared/states/search.state';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    templateUrl: './training-list.component.html',
})
export class TrainingsListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'TrainingList';
    tableSearch!: NzTableSearch<TrainingSearch>;
    tableData: NzTableData<Training> = new NzTableData<Training>();
    presetRanges = DateTimeHelper.presetRanges;
    private accountId!: number;
    private parentAccountId!: number;

    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    constructor(
        private store: Store,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private authService: AuthService,
        private service: TrainingService,
        private message: NzNotificationService
    ) {
        this.parentAccountId = NumberHelper.toNumber(this.activatedRoute.parent?.parent?.snapshot.params['clientId']) || 0;
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[TrainingsListComponent.SEARCH_STATE_KEY] || {};
        });
        this.tableSearch = new NzTableSearch<TrainingSearch>(new TrainingSearch(), 'completedDate', 'DESC');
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
        this.tableSearch = new NzTableSearch<TrainingSearch>(new TrainingSearch(), 'completedDate', 'DESC');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.parentAccountId = this.parentAccountId;
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAll(this.tableSearch).subscribe((data: NzTableData<Training>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(TrainingsListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    addEditTraining(training: Training | null = null): void {
        this.router.navigate(['../', ...(training ? ['edit', training.id] : ['add'])], { relativeTo: this.activatedRoute });
    }

    viewTraining(training: Training): void {
        this.router.navigate(['../view', training.id], { relativeTo: this.activatedRoute });
    }

    deactivateTraining(training: Training) {
        this.service.delete(training.id).subscribe({
            next: () => {
                this.message.success(Messages.trainingDeactivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    activateTraining(training: Training) {
        this.service.restore(training.id).subscribe({
            next: () => {
                this.message.success(Messages.trainingActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    onExceptionReportClicked(): void {
        this.router.navigate(['../exception-report'], { relativeTo: this.activatedRoute });
    }
}
