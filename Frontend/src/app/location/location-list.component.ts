import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Store } from '@ngxs/store';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AddSearchState } from '../shared/states/search.state';
import { Assert } from '../utilities/assert';
import { Messages } from '../utilities/message';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { NumberHelper } from '../utilities/number.helper';
import { LocationService } from './location.service';
import { Location, LocationSearch } from '../models/location';

@Component({
    templateUrl: './location-list.component.html',
})
export class LocationListComponent implements OnInit {
    private static SEARCH_STATE_KEY = 'LocationList';
    tableSearch!: NzTableSearch<LocationSearch>;
    tableData: NzTableData<Location> = new NzTableData<Location>();
    accountId: number;
    canEditPage = false;
    downloading = false;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private store: Store,
        private service: LocationService,
        private message: NzNotificationService
    ) {
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[LocationListComponent.SEARCH_STATE_KEY] || {};
        });
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.tableSearch = new NzTableSearch<LocationSearch>(new LocationSearch(), 'name');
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
        this.tableSearch = new NzTableSearch<LocationSearch>(new LocationSearch(), 'name');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAllAtOnce(this.tableSearch).subscribe((data: NzTableData<Location>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(LocationListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    onCreateClicked(): void {
        this.router.navigate(['../add'], { relativeTo: this.activatedRoute });
    }

    onEditClicked(row: Location): void {
        this.router.navigate(['../edit', row.id], { relativeTo: this.activatedRoute });
    }

    onActivateClicked(row: Location): void {
        this.service.restore(row.id).subscribe({
            next: () => {
                this.message.success(Messages.LocationActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    onDeactivateClicked(row: Location) {
        this.service.delete(row.id).subscribe({
            next: () => {
                this.message.success(Messages.LocationDeactivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    import(): void {
        this.router.navigate(['../import'], { relativeTo: this.activatedRoute });
    }

    autoGenerate(): void {
        this.router.navigate(['../autogenerate'], { relativeTo: this.activatedRoute });
    }
}
