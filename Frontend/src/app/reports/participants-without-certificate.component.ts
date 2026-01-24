import { Component, OnDestroy, OnInit } from '@angular/core';
import { BehaviorSubject, debounceTime, switchMap } from 'rxjs';
import { AccountService } from '../account/account.service';
import { Account, AccountSearch } from '../models/account';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { ReportService } from './report.service';
import { ParticipantsWithoutCertificateRequest, ParticipantWithoutCertificate } from '../models/report';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { ActivatedRoute } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { AuthService } from '../auth/auth.service';
import { RouteHelper } from '../utilities/route.helper';
import { CertificationTypeService } from '../shared/services/certificaiton-type.service';
import { CertificationType, CertificationTypeSearch } from '../models/certification-type';

@Component({
    templateUrl: './participants-without-certificate.component.html',
})
export class ParticipantsWithoutCertificateComponent implements OnInit, OnDestroy {
    request: ParticipantsWithoutCertificateRequest = new ParticipantsWithoutCertificateRequest('accountName', 'ASC');
    tableSearchA: NzTableSearch<AccountSearch> = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
    tableSearchC: NzTableSearch<CertificationTypeSearch> = new NzTableSearch<CertificationTypeSearch>(
        new CertificationTypeSearch(),
        'name'
    );
    tableData: NzTableData<ParticipantWithoutCertificate> = new NzTableData<ParticipantWithoutCertificate>();
    searchAccountChange$ = new BehaviorSubject('');
    searchCertificationTypeChange$ = new BehaviorSubject('');
    accounts: Account[] = [];
    certificationTypes: CertificationType[] = [];

    private parentAccountId = 0;

    get recordTypes(): string[] {
        return ['active', 'inactive', 'all'];
    }

    get isSchoolDistrict(): boolean {
        return [AccountTypeId.School, AccountTypeId.District].includes(this.authService.getAccountTypeId());
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private service: ReportService,
        private authService: AuthService,
        private accountService: AccountService,
        private certificationTypeService: CertificationTypeService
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

        this.searchCertificationTypeChange$
            .asObservable()
            .pipe(debounceTime(500))
            .pipe(
                switchMap((searchkey: string) => {
                    this.tableSearchC.search.value = searchkey;
                    return this.certificationTypeService.getAllAtOnce(this.tableSearchC);
                })
            )
            .subscribe((tableData: NzTableData<CertificationType>) => (this.certificationTypes = tableData.data));

        this.onResetClicked();
    }

    ngOnDestroy(): void {
        this.searchAccountChange$.unsubscribe();
        this.searchCertificationTypeChange$.unsubscribe();
    }

    onSortOrderChange(sortField: any, sortOrder: string | null): void {
        this.request.setSort(sortField, sortOrder);
        this.refresh();
    }

    onAccountChange(): void {
        this.refresh();
    }

    onAccountSearch(value: string): void {
        this.searchAccountChange$.next(value);
    }

    onCertificationTypeChange(): void {
        this.refresh();
    }

    onCertificationTypeSearch(value: string): void {
        this.searchCertificationTypeChange$.next(value);
    }

    onResetClicked(): void {
        this.request = new ParticipantsWithoutCertificateRequest('accountName', 'ASC');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.request.pageIndex = 1;
        }
        this.request.parentAccountId = this.parentAccountId;
        this.service.participantsWithoutCertificate(this.request).subscribe((data: NzTableData<ParticipantWithoutCertificate>) => {
            this.tableData = data;
        });
    }

    exportToXlsx(): void {
        this.service.participantsWithoutCertificateToXlsx(this.request).subscribe((data: any) => {
            SaveAsHelper.xlsx(data, 'Participants-Without-Certificate.xlsx');
        });
    }
}
