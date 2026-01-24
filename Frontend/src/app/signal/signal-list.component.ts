import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { NumberHelper } from '../utilities/number.helper';
import { SignalService } from './signal.service';
import { Signal, SignalSearch } from '../models/signal';
import { NgForm } from '@angular/forms';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { Subscription, catchError, of } from 'rxjs';
import { CommonFunctions } from '../utilities/common-functions';
import { RouteHelper } from '../utilities/route.helper';

@Component({
    templateUrl: './signal-list.component.html',
})
export class SignalListComponent implements OnInit, OnDestroy {
    @ViewChild('tplNewSignalForm') tplNewSignalForm!: TemplateRef<object>;
    @ViewChild('signalForm', { static: false }) signalForm!: NgForm;

    private static SEARCH_STATE_KEY = 'SignalList';
    tableSearch!: NzTableSearch<SignalSearch>;
    tableData: NzTableData<Signal> = new NzTableData<Signal>();
    rowInEdit = -1;
    rowInEditId = -1;
    accountId: number;
    newSignal: Signal = new Signal();
    inSchoolEditPage = false;
    private modalRefNS: NzModalRef | null = null;
    private modalRefNSS: Subscription | null = null;
    private signalFormS: Subscription | null | undefined = null;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private service: SignalService,
        private modalService: NzModalService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[SignalListComponent.SEARCH_STATE_KEY] || {};
        });
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.data['accountId']) || 0;
        this.tableSearch = new NzTableSearch<SignalSearch>(new SignalSearch(), 'id');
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
        if (this.modalRefNSS) {
            this.modalRefNSS.unsubscribe();
        }
        if (this.signalFormS) {
            this.signalFormS.unsubscribe();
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
        this.tableSearch = new NzTableSearch<SignalSearch>(new SignalSearch(), 'id');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.rowInEdit = -1;
        this.rowInEditId = -1;
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAllAtOnce(this.tableSearch).subscribe((data: NzTableData<Signal>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(SignalListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onEditClicked(row: Signal): void {
        this.rowInEdit = row.id;
        this.rowInEditId = row.idByAccountId || 0;
    }

    onSaveClicked(row: Signal): void {
        this.service.save(this.accountId, row.id, row).subscribe(() => {
            this.message.success(Messages.signalSaveSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.rowInEditId = -1;
            this.refresh();
        });
    }

    onDeleteClicked(row: Signal): void {
        this.service.deleteById(this.accountId, row.id, row.idByAccountId || 0).subscribe(() => {
            this.message.success(Messages.signalDeleteSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.rowInEditId = -1;
            this.refresh();
        });
    }

    onClearAll(): void {
        this.service.deleteAll(this.accountId).subscribe(() => {
            this.message.success(Messages.signalDeleteAllSuccess, '', {
                nzKey: 'key',
            });
            this.rowInEdit = -1;
            this.rowInEditId = -1;
            this.refresh();
        });
    }

    applyToAllSchools(): void {
        this.service.applyToAllSchools(this.accountId).subscribe(() => {
            this.message.success(Messages.signalApplyToAllSchoolsSuccess, '', {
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

    addNewSignal(): void {
        if (this.modalRefNSS) {
            this.modalRefNSS.unsubscribe();
        }
        this.newSignal = new Signal();
        this.newSignal.forAccountIds = [this.accountId];
        this.modalRefNS = this.modalService.create({
            nzTitle: 'New Signal',
            nzContent: this.tplNewSignalForm,
            nzOkText: 'Add',
            nzOkDisabled: true,
            nzOnOk: () =>
                new Promise(resolve => {
                    this.service
                        .create(this.newSignal)
                        .pipe(
                            catchError(error => {
                                console.log(error);
                                CommonFunctions.setFormError(error, this.signalForm.form);
                                resolve(false);
                                return of(null);
                            })
                        )
                        .subscribe((savedSignal: Signal | null) => {
                            if (savedSignal) {
                                this.refresh();
                            }
                            resolve(savedSignal ? true : false);
                        });
                }),
        });
        this.modalRefNSS = this.modalRefNS.afterOpen.subscribe(() => {
            if (this.signalFormS) {
                this.signalFormS.unsubscribe();
            }
            this.signalFormS = this.signalForm.valueChanges?.subscribe(() => {
                if (this.modalRefNS) {
                    this.modalRefNS?.updateConfig({
                        nzOkDisabled: this.signalForm.valid !== true,
                    });
                }
            });
        });
    }
}
