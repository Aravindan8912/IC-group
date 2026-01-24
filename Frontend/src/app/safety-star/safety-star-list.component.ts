import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Store } from '@ngxs/store';
import { Assert } from '../utilities/assert';
import { AddSearchState } from '../shared/states/search.state';
import { SafetyStarService } from './safety-star.service';
import { SafetyStar, SafetyStarModalData, SafetyStarSearch } from '../models/safety-star';
import { NzModalService } from 'ng-zorro-antd/modal';
import { SafetyStarFormComponent } from './safety-star-form.component';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { AuthService } from '../auth/auth.service';
import { Roles } from '../models/helpers/role.helper';

@Component({
    templateUrl: './safety-star-list.component.html',
})
export class SafetyStarListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'SafetyStarList';
    tableSearch!: NzTableSearch<SafetyStarSearch>;
    tableData: NzTableData<SafetyStar> = new NzTableData<SafetyStar>();
    private accountId!: number;

    get isAdmin(): boolean {
        return this.authService.getRoleId() === Roles.Principal || this.authService.isImpersonating();
    }

    constructor(
        private store: Store,
        private activatedRoute: ActivatedRoute,
        private authService: AuthService,
        private service: SafetyStarService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[SafetyStarListComponent.SEARCH_STATE_KEY] || {};
        });
        this.tableSearch = new NzTableSearch<SafetyStarSearch>(new SafetyStarSearch(), 'dateAwarded', 'DESC');
        if (!this.isAdmin) {
            this.tableSearch.search.awardedToId = this.authService.getUserId();
        }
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
        this.tableSearch = new NzTableSearch<SafetyStarSearch>(new SafetyStarSearch(), 'dateAwarded', 'DESC');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAll(this.tableSearch).subscribe((data: NzTableData<SafetyStar>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(SafetyStarListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    addEditSafetyStar(safetyStar: SafetyStar | null = null): void {
        const modalRef = this.modalService.create<SafetyStarFormComponent, SafetyStarModalData, SafetyStar>({
            nzTitle: safetyStar ? 'Edit Safety Star' : 'Add Safety Star',
            nzContent: SafetyStarFormComponent,
            nzData: { accountId: this.accountId, safetyStar: safetyStar },
            nzFooter: null,
        });
        modalRef.afterClose.subscribe((safetyStar: SafetyStar | undefined) => {
            if (!safetyStar) {
                return;
            }
            this.refresh();
        });
    }

    deactivate(safetyStar: SafetyStar) {
        this.service.delete(safetyStar.id).subscribe({
            next: () => {
                this.message.success(Messages.safetyStarDeactivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    activate(safetyStar: SafetyStar) {
        this.service.restore(safetyStar.id).subscribe({
            next: () => {
                this.message.success(Messages.safetyStarActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    onDownloadFile(safetyStar: SafetyStar): void {
        this.service.downloadFile(safetyStar.id).subscribe({
            next: (blob: Blob) => {
                SaveAsHelper.pdf(blob, 'SafetyStarAward.pdf');
            },
            error: error => {
                console.error('Error downloading safety star:', error);
            },
        });
    }
}
