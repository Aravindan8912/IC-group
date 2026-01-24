import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { ICGroupTeamService } from './icgroup-team.service';

@Component({
    templateUrl: './team-list.component.html',
})
export class TeamListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'ICGroupTeamList';
    tableSearch!: NzTableSearch<AccountUserSearch>;
    tableData: NzTableData<AccountUser> = new NzTableData<AccountUser>();

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private teamService: ICGroupTeamService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[TeamListComponent.SEARCH_STATE_KEY] || {};
        });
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
        this.teamService.getAll(this.tableSearch).subscribe((data: NzTableData<AccountUser>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(TeamListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onCreateClicked(): void {
        this.router.navigate(['../add'], { relativeTo: this.activatedRoute });
    }

    onEditClicked(row: AccountUser): void {
        this.router.navigate(['../edit', row.userId], { relativeTo: this.activatedRoute });
    }

    onActivateClicked(row: AccountUser): void {
        this.teamService.restore(row.userId).subscribe({
            next: () => {
                this.message.success(Messages.icgroupTeamUserActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }
}
