import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { NumberHelper } from '../utilities/number.helper';
import { StaffPositionService } from './staff-position.service';
import { StaffPosition, StaffPositionSearch } from '../models/staff-position';
import { NgForm } from '@angular/forms';
import { Subscription, catchError, of } from 'rxjs';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { CommonFunctions } from '../utilities/common-functions';
import { RouteHelper } from '../utilities/route.helper';

@Component({
    templateUrl: './staff-position-list.component.html',
})
export class StaffPositionListComponent implements OnInit, OnDestroy {
    @ViewChild('tplNewTitleForm') tplNewTitleForm!: TemplateRef<object>;
    @ViewChild('titleForm', { static: false }) titleForm!: NgForm;

    private static SEARCH_STATE_KEY = 'StaffPositionList';
    tableSearch!: NzTableSearch<StaffPositionSearch>;
    tableData: NzTableData<StaffPosition> = new NzTableData<StaffPosition>();
    rowInEdit = -1;
    rowInEditId = -1;
    accountId: number;
    newTitle: StaffPosition = new StaffPosition();
    inSchoolEditPage = false;
    private modalRefNT: NzModalRef | null = null;
    private modalRefNTS: Subscription | null = null;
    private titleFormS: Subscription | null | undefined = null;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private service: StaffPositionService,
        private modalService: NzModalService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[StaffPositionListComponent.SEARCH_STATE_KEY] || {};
        });
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.data['accountId']) || 0;
        this.tableSearch = new NzTableSearch<StaffPositionSearch>(new StaffPositionSearch(), 'sortOrder');
        if (Assert.isNotEmptyObject(tableSearchFromState)) {
            this.tableSearch = Object.assign(this.tableSearch, tableSearchFromState);
        }
        const routeParams = RouteHelper.getRouteParams(this.activatedRoute);
        this.inSchoolEditPage = routeParams['schoolId'] == this.accountId;
    }

    ngOnInit(): void {
        this.refresh();
    }

    ngOnDestroy(): void {
        if (this.modalRefNTS) {
            this.modalRefNTS.unsubscribe();
        }
        if (this.titleFormS) {
            this.titleFormS.unsubscribe();
        }
    }

    onSortOrderChange(sortField: string, sortOrder: string | null): void {
        this.tableSearch.setSort(sortField, sortOrder);
        this.refresh();
    }

    onSearchClicked(): void {
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<StaffPositionSearch>(new StaffPositionSearch(), 'sortOrder');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.rowInEdit = -1;
        this.rowInEditId = -1;
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAllAtOnce(this.tableSearch).subscribe((data: NzTableData<StaffPosition>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(StaffPositionListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onEditClicked(row: StaffPosition): void {
        this.rowInEdit = row.id;
        this.rowInEditId = row.idByAccountId || 0;
    }

    onSaveClicked(row: StaffPosition): void {
        this.service.save(this.accountId, row.id, row).subscribe(() => {
            this.message.success(Messages.staffPositionSaveSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.rowInEditId = -1;
        });
    }

    onDeleteClicked(row: StaffPosition): void {
        this.service.deleteById(this.accountId, row.id, row.idByAccountId || 0).subscribe(() => {
            this.message.success(Messages.staffPositionDeleteSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.rowInEditId = -1;
            this.refresh();
        });
    }

    onClearAll(): void {
        this.service.deleteAll(this.accountId).subscribe(() => {
            this.message.success(Messages.staffPositionDeleteAllSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.rowInEditId = -1;
            this.refresh();
        });
    }

    applyToAllSchools(): void {
        this.service.applyToAllSchools(this.accountId).subscribe(() => {
            this.message.success(Messages.staffPositionApplyToAllSchoolsSuccess, '', {
                nzKey: 'key',
            });
        });
    }

    onCancelClicked(): void {
        this.rowInEdit = -1;
        this.rowInEditId = -1;
    }

    import(): void {
        this.router.navigate(['../import'], { relativeTo: this.activatedRoute });
    }

    addNewTitle(): void {
        if (this.modalRefNTS) {
            this.modalRefNTS.unsubscribe();
        }
        this.newTitle = new StaffPosition();
        this.newTitle.name = '';
        this.newTitle.description = '';
        this.modalRefNT = this.modalService.create({
            nzTitle: 'New Staff Position',
            nzContent: this.tplNewTitleForm,
            nzOkText: 'Add',
            nzOkDisabled: true,
            nzOnOk: () =>
                new Promise(resolve => {
                    this.service
                        .create(this.newTitle)
                        .pipe(
                            catchError(error => {
                                console.log(error);
                                CommonFunctions.setFormError(error, this.titleForm.form);
                                resolve(false);
                                return of(null);
                            })
                        )
                        .subscribe((savedStaffPoisition: StaffPosition | null) => {
                            if (savedStaffPoisition) {
                                this.refresh();
                            }
                            resolve(savedStaffPoisition ? true : false);
                        });
                }),
        });
        this.modalRefNTS = this.modalRefNT.afterOpen.subscribe(() => {
            if (this.titleFormS) {
                this.titleFormS.unsubscribe();
            }
            this.titleFormS = this.titleForm.valueChanges?.subscribe(() => {
                if (this.modalRefNT) {
                    this.modalRefNT?.updateConfig({
                        nzOkDisabled: this.titleForm.valid !== true,
                    });
                }
            });
        });
    }
}
