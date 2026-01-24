import { Component, OnDestroy, OnInit } from '@angular/core';
import { BehaviorSubject, debounceTime, switchMap } from 'rxjs';
import { AccountService } from '../account/account.service';
import { Account, AccountSearch } from '../models/account';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { ReportService } from './report.service';
import { SafetyCommittee, SafetyCommitteeRequest, presetRanges } from '../models/report';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { IFilePathDto } from '../models/file';
import { FileHelper } from '../utilities/file.helper';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ActivatedRoute } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { AuthService } from '../auth/auth.service';
import { RouteHelper } from '../utilities/route.helper';
import { SafetyCommitteeMinuteService } from '../safety-committee/safety-committee-minute.service';
import { SafetyCommitteeMinute } from '../models/safety-committee-minute';
import { MinuteViewComponent } from './views/minute-view.component';

@Component({
    templateUrl: './safety-committee.component.html',
})
export class ReportSafetyCommitteeComponent implements OnInit, OnDestroy {
    request: SafetyCommitteeRequest = new SafetyCommitteeRequest('accountName', 'ASC');
    tableSearchA: NzTableSearch<AccountSearch> = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
    tableData: NzTableData<SafetyCommittee> = new NzTableData<SafetyCommittee>();
    searchAccountChange$ = new BehaviorSubject('');
    accounts: Account[] = [];
    presetRanges = presetRanges;

    private parentAccountId = 0;

    get recordTypes(): string[] {
        return ['active', 'inactive', 'all'];
    }

    get attendees(): number {
        return this.tableData.data.reduce((pv, cv) => pv + Number(cv.attendees), 0);
    }

    get isSchoolDistrict(): boolean {
        return [AccountTypeId.School, AccountTypeId.District].includes(this.authService.getAccountTypeId());
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private service: ReportService,
        private authService: AuthService,
        private accountService: AccountService,
        private scService: SafetyCommitteeMinuteService,
        private modalService: NzModalService
    ) {
        const routeParams = RouteHelper.getRouteParams(this.activatedRoute);
        this.parentAccountId = NumberHelper.toNumber(routeParams['clientId']) || 0;
    }

    ngOnInit() {
        this.tableSearchA.search.accountTypeIds = [AccountTypeId.District, AccountTypeId.School];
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
        this.request.meetingDateRange = DateTimeHelper.setDayDuration(dateRange);
        this.refresh();
    }

    onResetClicked(): void {
        this.request = new SafetyCommitteeRequest('accountName', 'ASC');
        this.request.meetingDateRange = presetRanges['This Year'];
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.request.pageIndex = 1;
        }
        this.request.parentAccountId = this.parentAccountId;
        this.service.safetyCommittee(this.request).subscribe((data: NzTableData<SafetyCommittee>) => {
            this.tableData = data;
        });
    }

    exportToXlsx(): void {
        this.service.safetyCommitteeToXlsx(this.request).subscribe((data: any) => {
            SaveAsHelper.xlsx(data, 'Safety-Committee.xlsx');
        });
    }

    onDownloadFile = (attachmentPath: string): void => {
        this.scService.getMinuteFile({ path: attachmentPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(attachmentPath) || 'attachment');
        });
    };

    onView = (minuteId: number): void => {
        this.scService.get(minuteId).subscribe((minute: SafetyCommitteeMinute) => {
            this.modalService.create<MinuteViewComponent, { minute: SafetyCommitteeMinute }>({
                nzContent: MinuteViewComponent,
                nzWidth: '800px',
                nzData: {
                    minute: minute,
                },
                nzFooter: null,
            });
        });
    };
}
