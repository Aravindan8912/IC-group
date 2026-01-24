import { Component, OnInit } from '@angular/core';
import { AccountService } from '../account/account.service';
import { ActivatedRoute, Router } from '@angular/router';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { Account, AccountSearch } from '../models/account';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { ExcelHelper } from '../utilities/excel.helper';

@Component({
    templateUrl: './client-status.component.html',
})
export class ClientStatusComponent implements OnInit {
    tableSearch = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
    tableData = new NzTableData<Account>();
    private parentAccountId = 0;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private accountService: AccountService
    ) {
        this.tableSearch.search.accountTypeIds = [AccountTypeId.Client];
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
        this.router.navigate(['../', row.id, 'view'], { relativeTo: this.activatedRoute });
    }

    onExportClicked(): void {
        ExcelHelper.generateCsv(
            this.tableData.data.map(d => {
                return {
                    'Client Name': d.name,
                    'Position Titles': d.onboardingStatus.roles ? 'Completed' : 'Pending',
                    'Signals Nomenclature': d.onboardingStatus.signals ? 'Completed' : 'Pending',
                    'SERT Nomenclature': d.onboardingStatus.sert ? 'Completed' : 'Pending',
                };
            }),
            'client-status',
            'Client Status'
        );
    }
}
