import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddSearchState, ClearSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { AccountService } from '../account/account.service';
import { Account, AccountSearch } from '../models/account';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { NumberHelper } from '../utilities/number.helper';
import { AuthService } from '../auth/auth.service';
import { AuthUser } from '../models/auth-user';

@Component({
    templateUrl: './account-list.component.html',
})
export class AccountListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'SchoolsList';
    tableSearch!: NzTableSearch<AccountSearch>;
    tableData: NzTableData<Account> = new NzTableData<Account>();
    private parentAccountId: number;
    dataLoaded = false;

    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private authService: AuthService,
        private accountService: AccountService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[AccountListComponent.SEARCH_STATE_KEY] || {};
        });
        this.tableSearch = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
        if (Assert.isNotEmptyObject(tableSearchFromState)) {
            this.tableSearch = Object.assign(this.tableSearch, tableSearchFromState);
        }

        if (this.isICGroup) {
            this.parentAccountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.data['client'].id || 0);
        } else {
            this.parentAccountId = this.authService.getAccountId();
        }
    }

    ngOnInit(): void {
        this.tableSearch.search.accountTypeIds = [AccountTypeId.District, AccountTypeId.School];
        this.tableSearch.search.parentAccountId = this.parentAccountId;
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
        this.tableSearch.search.accountTypeIds = [AccountTypeId.District, AccountTypeId.School];
        this.tableSearch.search.parentAccountId = this.parentAccountId;
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.dataLoaded = false;
        this.accountService.getAll(this.tableSearch).subscribe((data: NzTableData<Account>) => {
            this.tableData = data;
            this.dataLoaded = true;
            this.store.dispatch(new AddSearchState(AccountListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onCreateClicked(): void {
        this.router.navigate(['../add'], { relativeTo: this.activatedRoute });
    }

    onEditClicked(row: Account): void {
        this.router.navigate(['../', row.id, 'edit'], { relativeTo: this.activatedRoute }).then(() => {
            this.store.dispatch(new ClearSearchState(['SchoolsList']));
        });
    }

    onViewClicked(row: Account): void {
        this.router.navigate(['../', row.id, 'view'], { relativeTo: this.activatedRoute }).then(() => {
            this.store.dispatch(new ClearSearchState(['SchoolsList']));
        });
    }

    impersonateSchool(account: Account) {
        this.authService.impersonateAccount(account.id, account.principalAccountUser?.userId).subscribe((authUser: AuthUser) => {
            this.authService.navigateBasedOnAccountTypeId(authUser).then(() => {
                window.location.reload();
            });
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

    import(): void {
        this.router.navigate(['../import-schools'], { relativeTo: this.activatedRoute });
    }
}
