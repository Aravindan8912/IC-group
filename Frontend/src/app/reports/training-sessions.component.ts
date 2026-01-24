import { Component, OnDestroy, OnInit } from '@angular/core';
import { BehaviorSubject, debounceTime, switchMap } from 'rxjs';
import { AccountService } from '../account/account.service';
import { Account, AccountSearch } from '../models/account';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { ReportService } from './report.service';
import { TrainingSessions, TrainingSessionsRequest, presetRanges } from '../models/report';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { TrainingService } from '../training/training.service';
import { IFilePathDto } from '../models/file';
import { FileHelper } from '../utilities/file.helper';
import { Training } from '../models/training';
import { NzModalService } from 'ng-zorro-antd/modal';
import { TrainingViewComponent } from './views/training-view.component';
import { ActivatedRoute } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { AuthService } from '../auth/auth.service';
import { RouteHelper } from '../utilities/route.helper';

@Component({
    templateUrl: './training-sessions.component.html',
})
export class ReportTrainingSessionsComponent implements OnInit, OnDestroy {
    request: TrainingSessionsRequest = new TrainingSessionsRequest('accountName', 'ASC');
    tableSearchA: NzTableSearch<AccountSearch> = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
    tableData: NzTableData<TrainingSessions> = new NzTableData<TrainingSessions>();
    searchAccountChange$ = new BehaviorSubject('');
    accounts: Account[] = [];
    presetRanges = presetRanges;

    private parentAccountId = 0;

    get recordTypes(): string[] {
        return ['active', 'inactive', 'all'];
    }

    get participants(): number {
        return this.tableData.data.reduce((pv, cv) => pv + Number(cv.participants), 0);
    }

    get isSchoolDistrict(): boolean {
        return [AccountTypeId.School, AccountTypeId.District].includes(this.authService.getAccountTypeId());
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private service: ReportService,
        private authService: AuthService,
        private accountService: AccountService,
        private trainingService: TrainingService,
        private modalService: NzModalService
    ) {
        const routeParams = RouteHelper.getRouteParams(this.activatedRoute);
        this.parentAccountId = NumberHelper.toNumber(routeParams['clientId']) || 0;
    }

    ngOnInit() {
        this.tableSearchA.search.accountTypeIds = [AccountTypeId.Client, AccountTypeId.District, AccountTypeId.School];
        this.searchAccountChange$
            .asObservable()
            .pipe(debounceTime(500))
            .pipe(
                switchMap((searchkey: string) => {
                    this.tableSearchA.search.value = searchkey;
                    return this.accountService.getAllAtOnce(this.tableSearchA);
                })
            )
            .subscribe((tableData: NzTableData<Account>) => (this.accounts = tableData.data));
        this.onResetClicked();
    }

    ngOnDestroy(): void {
        this.searchAccountChange$.unsubscribe();
    }

    onSortOrderChange(sortField: any, sortOrder: string | null): void {
        this.request.setSort(sortField, sortOrder);
        this.refresh();
    }

    onAccountChange(): void {
        this.refresh();
    }

    onSearchChange(): void {
        this.refresh();
    }

    onAccountSearch(value: string): void {
        this.searchAccountChange$.next(value);
    }

    onDateChange(dateRange: Date[]): void {
        this.request.completedDateRange = DateTimeHelper.setDayDuration(dateRange);
        this.refresh();
    }

    onResetClicked(): void {
        this.request = new TrainingSessionsRequest('accountName', 'ASC');
        this.request.completedDateRange = presetRanges['This Year'];
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.request.pageIndex = 1;
        }
        this.request.parentAccountId = this.parentAccountId;
        this.service.trainingSessions(this.request).subscribe((data: NzTableData<TrainingSessions>) => {
            this.tableData = data;
        });
    }

    exportToXlsx(): void {
        this.service.trainingSessionsToXlsx(this.request).subscribe((data: any) => {
            SaveAsHelper.xlsx(data, 'Training-Sessions.xlsx');
        });
    }

    onDownloadFile = (attachmentPath: string): void => {
        this.trainingService.getAttachmentFile({ path: attachmentPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(attachmentPath) || 'attachment');
        });
    };

    onView = (trainingId: number): void => {
        this.trainingService.get(trainingId).subscribe((training: Training) => {
            this.modalService.create<TrainingViewComponent, { training: Training }>({
                nzContent: TrainingViewComponent,
                nzWidth: '800px',
                nzData: {
                    training: training,
                },
                nzFooter: null,
            });
        });
    };
}
