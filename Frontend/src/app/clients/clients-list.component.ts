import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { ClearSearchStateByName } from '../shared/states/search.state';
import { Messages } from '../utilities/message';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { AccountService } from '../account/account.service';
import { Account, AccountSearch } from '../models/account';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { AccountStructure, convertToAccountStructure } from '../models/helpers/account.helper';

@Component({
    templateUrl: './clients-list.component.html',
})
export class ClientsListComponent implements OnInit {
    districts: Account[] = [];
    tableSearch!: NzTableSearch<AccountSearch>;
    tableData: NzTableData<AccountStructure> = new NzTableData<AccountStructure>();
    dataLoaded = false;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private accountService: AccountService,
        private message: NzNotificationService
    ) {
        this.tableSearch = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
        this.tableSearch.search.accountTypeIds = [AccountTypeId.Client];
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

    onDistrictChanged(): void {
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
        this.tableSearch.search.accountTypeIds = [AccountTypeId.Client];
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.dataLoaded = false;
        this.accountService.getAll(this.tableSearch).subscribe((tableData: NzTableData<Account>) => {
            this.tableData = NzTableData.clone(tableData, account =>
                convertToAccountStructure(account, ['ExecutiveOfficer', 'Liaison', 'BillingContact', 'ITContact'])
            );
            this.dataLoaded = true;
        });
    }

    onCreateClicked(): void {
        this.router.navigate(['../add'], { relativeTo: this.activatedRoute }).then(() => {
            this.store.dispatch(new ClearSearchStateByName('SchoolsList'));
        });
    }

    onStatusClicked() {
        this.router.navigate(['../client-status'], { relativeTo: this.activatedRoute });
    }

    onExceptionReportClicked(): void {
        this.router.navigate(['../exception-report'], { relativeTo: this.activatedRoute });
    }

    onViewClicked(row: Account): void {
        this.router.navigate(['../', row.id, 'view'], { relativeTo: this.activatedRoute }).then(() => {
            this.store.dispatch(new ClearSearchStateByName('SchoolsList'));
        });
    }

    onActivateClicked(row: Account): void {
        this.accountService.restore(row.id).subscribe({
            next: () => {
                this.message.success(Messages.accountActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }
}
