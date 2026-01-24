import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { RosterService } from './roster.service';
import { NumberHelper } from '../utilities/number.helper';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    templateUrl: './roster-list.component.html',
})
export class RosterListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'RosterList';
    tableSearch!: NzTableSearch<AccountUserSearch>;
    tableData: NzTableData<AccountUser> = new NzTableData<AccountUser>();
    accountId: number;
    dataLoaded = false;

    get isSchoolView(): boolean {
        return (
            this.authService.getAccountTypeId() === AccountTypeId.District || this.authService.getAccountTypeId() === AccountTypeId.School
        );
    }

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private authService: AuthService,
        private service: RosterService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[RosterListComponent.SEARCH_STATE_KEY] || {};
        });
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.tableSearch = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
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

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.dataLoaded = false;
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAll(this.tableSearch).subscribe((data: NzTableData<AccountUser>) => {
            this.tableData = data;
            this.dataLoaded = true;
            this.store.dispatch(new AddSearchState(RosterListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onCreateClicked(): void {
        this.router.navigate(['../add'], { relativeTo: this.activatedRoute });
    }

    onEditClicked(row: AccountUser): void {
        this.router.navigate(['../view', row.userId], { relativeTo: this.activatedRoute });
    }

    onActivateClicked(row: AccountUser): void {
        this.service.restoreById(row.accountId, row.userId).subscribe({
            next: () => {
                this.message.success(Messages.rosterActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    import(): void {
        this.router.navigate(['../import'], { relativeTo: this.activatedRoute });
    }
}
