import { Component, OnInit } from '@angular/core';
import { AccountService } from '../account/account.service';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { Account, AccountSearch } from '../models/account';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { ExcelHelper } from '../utilities/excel.helper';

@Component({
    templateUrl: './school-status.component.html',
})
export class SchoolStatusComponent implements OnInit {
    tableSearch = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
    tableData = new NzTableData<Account>();
    private parentAccountId = 0;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private accountService: AccountService
    ) {
        this.parentAccountId = NumberHelper.toNumber(this.activatedRoute.parent?.snapshot.params['clientId']) || 0;
        this.tableSearch.search.parentAccountId = this.parentAccountId;
        this.tableSearch.search.accountTypeIds = [AccountTypeId.District, AccountTypeId.School];
    }

    ngOnInit() {
        this.refresh();
    }

    onSortOrderChange(sortField: string, sortOrder: string | null): void {
        this.tableSearch.setSort(sortField, sortOrder);
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.accountService.getAllAtOnce(this.tableSearch).subscribe((tableDataA: NzTableData<Account>) => {
            this.tableData = tableDataA;
        });
    }

    onViewClicked(row: Account): void {
        this.router.navigate(['../schools', row.id, 'view'], { relativeTo: this.activatedRoute });
    }

    onExportClicked(): void {
        ExcelHelper.generateCsv(
            this.tableData.data.map(d => {
                return {
                    Type: d.accountType.name,
                    'School Name': d.name,
                    'School Info': d.onboardingStatus.schoolInfo ? 'Completed' : 'Pending',
                    'School Photos': d.onboardingStatus.schoolInfo ? 'Completed' : 'Pending',
                    'Position Titles': d.onboardingStatus.roles ? 'Completed' : 'Pending',
                    Staff: d.onboardingStatus.staff ? 'Completed' : 'Pending',
                    'Staff Photos': d.onboardingStatus.staffPhotos ? 'Completed' : 'Pending',
                    Schedules: d.onboardingStatus.schedules ? 'Completed' : 'Pending',
                    'Emergency #s': d.onboardingStatus.emergencyNumbers ? 'Completed' : 'Pending',
                    'Signals Nomenclature': d.onboardingStatus.signals ? 'Completed' : 'Pending',
                    'SERT Nomenclature': d.onboardingStatus.sert ? 'Completed' : 'Pending',
                    Maps: d.onboardingStatus.maps ? 'Completed' : 'Pending',
                    Locations: d.onboardingStatus.locations ? 'Completed' : 'Pending',
                };
            }),
            'school-status',
            'School Status'
        );
    }
}
