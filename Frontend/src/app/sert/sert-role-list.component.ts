import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { NumberHelper } from '../utilities/number.helper';
import { SertRoleService } from './sert-role.service';
import { SertRole, SertRoleSearch } from '../models/sert-role';
import { convertToSertGroup } from './sert.helper';
import { SertGroup } from '../models/types/sert.type';
import { RouteHelper } from '../utilities/route.helper';
import { SertDisplayTerms } from '../models/types/display-terms.type';
import { AccountService } from '../account/account.service';
import { NzModalService } from 'ng-zorro-antd/modal';

@Component({
    templateUrl: './sert-role-list.component.html',
})
export class SertRoleListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'SertRoleList';
    tableSearch!: NzTableSearch<SertRoleSearch>;
    tableData: NzTableData<SertRole> = new NzTableData<SertRole>();
    rowInEdit = -1;
    accountId: number;
    sertGroupTree: SertGroup[] = [];
    inSchoolEditPage = false;

    @ViewChild('displayTermsModal') displayTermsModal!: TemplateRef<any>;
    sertDisplayTerms: SertDisplayTerms = {
        shortForm: '',
        longForm: '',
    };

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private accountService: AccountService,
        private service: SertRoleService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[SertRoleListComponent.SEARCH_STATE_KEY] || {};
        });
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.data['accountId']) || 0;
        this.tableSearch = new NzTableSearch<SertRoleSearch>(new SertRoleSearch(), 'id');
        if (Assert.isNotEmptyObject(tableSearchFromState)) {
            this.tableSearch = Object.assign(this.tableSearch, tableSearchFromState);
        }
        const routeParams = RouteHelper.getRouteParams(this.activatedRoute);
        this.inSchoolEditPage = routeParams['schoolId'] == this.accountId;
    }

    ngOnInit(): void {
        this.accountService.get(this.accountId).subscribe(account => {
            this.sertDisplayTerms.shortForm = account.displayTerms.SERT.shortForm;
            this.sertDisplayTerms.longForm = account.displayTerms.SERT.longForm;
            this.refresh();
        });
    }

    onSortOrderChange(sortField: string, sortOrder: string | null): void {
        this.tableSearch.setSort(sortField, sortOrder);
        this.refresh();
    }

    onSearchClicked(): void {
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<SertRoleSearch>(new SertRoleSearch(), 'id');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.rowInEdit = -1;
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAllAtOnce(this.tableSearch).subscribe((data: NzTableData<SertRole>) => {
            this.tableData = data;
            this.sertGroupTree = convertToSertGroup(this.tableData.data);
            this.store.dispatch(new AddSearchState(SertRoleListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onEditClicked(row: SertRole): void {
        this.rowInEdit = row.id;
    }

    onSaveClicked(row: SertRole): void {
        this.service.save(this.accountId, row.id, row).subscribe(() => {
            this.message.success(Messages.sertRoleSaveSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.refresh();
        });
    }

    onDeleteClicked(row: SertRole): void {
        this.service.deleteById(this.accountId, row.id).subscribe(() => {
            this.message.success(Messages.sertRoleDeleteSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.refresh();
        });
    }

    onClearAll(): void {
        this.service.deleteAll(this.accountId).subscribe(() => {
            this.message.success(Messages.sertRoleDeleteAllSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.refresh();
        });
    }

    applyToAllSchools(): void {
        this.service.applyToAllSchools(this.accountId).subscribe(() => {
            this.message.success(Messages.sertRoleApplyToAllSchoolsSuccess, '', {
                nzKey: 'key',
            });
        });
    }

    onCancelClicked(): void {
        this.rowInEdit = -1;
    }

    import(): void {
        this.router.navigate(['../import'], { relativeTo: this.activatedRoute });
    }

    updateDisplayTerms(): void {
        this.modalService.create({
            nzContent: this.displayTermsModal,
            nzTitle: 'Update SERT Display Terms',
            nzOkDisabled: Assert.isEmptyString(this.sertDisplayTerms.shortForm) || Assert.isEmptyString(this.sertDisplayTerms.longForm),
            nzOnOk: () => {
                this.accountService.updateDisplayTerms(this.accountId, { SERT: this.sertDisplayTerms }).subscribe(() => {
                    this.message.success(Messages.displayTermsSaveSuccess, '', {
                        nzKey: 'key',
                    });
                });
            },
        });
    }
}
