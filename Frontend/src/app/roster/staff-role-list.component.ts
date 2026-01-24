import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { NumberHelper } from '../utilities/number.helper';
import { StaffRoleService } from './staff-role.service';
import { StaffRole, StaffRoleSearch } from '../models/staff-role';

@Component({
    templateUrl: './staff-role-list.component.html',
})
export class StaffRoleListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'StaffRoleList';
    tableSearch!: NzTableSearch<StaffRoleSearch>;
    tableData: NzTableData<StaffRole> = new NzTableData<StaffRole>();
    rowInEdit = -1;
    accountId: number;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private service: StaffRoleService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[StaffRoleListComponent.SEARCH_STATE_KEY] || {};
        });
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.tableSearch = new NzTableSearch<StaffRoleSearch>(new StaffRoleSearch(), 'name');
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
        this.tableSearch = new NzTableSearch<StaffRoleSearch>(new StaffRoleSearch(), 'name');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.rowInEdit = -1;
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAllAtOnce(this.tableSearch).subscribe((data: NzTableData<StaffRole>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(StaffRoleListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onEditClicked(row: StaffRole): void {
        this.rowInEdit = row.id;
    }

    onSaveClicked(row: StaffRole): void {
        this.service.save(this.accountId, row.id, row).subscribe(() => {
            this.message.success(Messages.staffRoleSaveSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
        });
    }

    onDeleteClicked(row: StaffRole): void {
        this.service.deleteById(this.accountId, row.id).subscribe(() => {
            this.message.success(Messages.staffRoleDeleteSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.refresh();
        });
    }

    onClearAll(): void {
        this.service.deleteAll(this.accountId).subscribe(() => {
            this.message.success(Messages.staffRoleDeleteAllSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.refresh();
        });
    }

    onCancelClicked(): void {
        this.rowInEdit = -1;
    }

    import(): void {
        this.router.navigate(['../import'], { relativeTo: this.activatedRoute });
    }
}
