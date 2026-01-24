import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { NumberHelper } from '../utilities/number.helper';
import { EmergencyNumberService } from './emergency-number.service';
import { EmergencyNumber, EmergencyNumberSearch } from '../models/emergency-number';
import { AuthService } from '../auth/auth.service';
import { SaveAsHelper } from '../utilities/save-as.helper';

@Component({
    templateUrl: './emergency-number-list.component.html',
})
export class EmergencyNumberListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'EmergencyNumberList';
    tableSearch!: NzTableSearch<EmergencyNumberSearch>;
    tableData: NzTableData<EmergencyNumber> = new NzTableData<EmergencyNumber>();
    accountId: number;
    canEditPage = false;
    downloading = false;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private authService: AuthService,
        private service: EmergencyNumberService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[EmergencyNumberListComponent.SEARCH_STATE_KEY] || {};
        });
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.tableSearch = new NzTableSearch<EmergencyNumberSearch>(new EmergencyNumberSearch(), 'sort_order');
        if (Assert.isNotEmptyObject(tableSearchFromState)) {
            this.tableSearch = Object.assign(this.tableSearch, tableSearchFromState);
        }
        this.canEditPage = true;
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
        this.tableSearch = new NzTableSearch<EmergencyNumberSearch>(new EmergencyNumberSearch(), 'sort_order');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAllAtOnce(this.tableSearch).subscribe((data: NzTableData<EmergencyNumber>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(EmergencyNumberListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onCreateClicked(): void {
        this.router.navigate(['../add'], { relativeTo: this.activatedRoute });
    }

    onEditClicked(row: EmergencyNumber): void {
        this.router.navigate(['../edit', row.id], { relativeTo: this.activatedRoute });
    }

    onActivateClicked(row: EmergencyNumber): void {
        this.service.restore(row.id).subscribe({
            next: () => {
                this.message.success(Messages.emergencyNumberActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    onDeactivateClicked(row: EmergencyNumber) {
        this.service.delete(row.id).subscribe({
            next: () => {
                this.message.success(Messages.emergencyNumberDeactivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    import(): void {
        this.router.navigate(['../import'], { relativeTo: this.activatedRoute });
    }

    onDownloadClick(): void {
        this.downloading = true;
        this.service.downloadPdf(this.accountId).subscribe({
            next: blob => {
                // Handle successful PDF download
                SaveAsHelper.pdf(blob, 'Emergency_Numbers.pdf');
                this.downloading = false;
            },
            error: () => {
                // Handle error
                this.downloading = false;
            },
        });
    }
}
