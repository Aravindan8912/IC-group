import { Component, OnDestroy, OnInit } from '@angular/core';
import { LocationService } from './location.service';
import { Location } from '../models/location';
import { Subscription } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { RecommendedAction } from '../models/types/recommended-action.type';
import { StringHelper } from '../utilities/string.helper';
import { MapService } from '../maps/map.service';
import { Map, MapSearch } from '../models/map';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import { ImportFilter, ValidationFilter } from '../models/types/import.type';
import { th } from 'date-fns/locale';

@Component({
    templateUrl: './location-autogenerate.component.html',
})
export class LocationAutogenerateComponent implements OnInit, OnDestroy {
    accountId: number;
    currentStep = 0;
    validatedData: Location[] = [];
    importedData: Location[] = [];
    validationFilter: ValidationFilter = 'Invalid';
    importFilter: ImportFilter = 'Rejected';
    loading = false;
    private subscriptions: Subscription[] = [];

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private locationService: LocationService,
        private mapService: MapService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
    }

    get allValidateChecked(): boolean {
        return (
            this.getValidatedFilteredData().length > 0 &&
            this.getValidatedFilteredData().filter(vd => vd.selectStatus === 'unselected').length <= 0
        );
    }

    get isAllValidateDisabled(): boolean {
        return (
            this.getValidatedFilteredData().length <= 0 ||
            this.getValidatedFilteredData().filter(vd => vd.validationStatus === 'Invalid').length > 0
        );
    }

    get hasAnyItemChecked(): boolean {
        return this.getValidatedFilteredData().filter(vd => vd.selectStatus === 'selected').length > 0;
    }

    ngOnInit(): void {
        // Fetch map locations on component init
        this.fetchAndValidateMapLocations();
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    fetchAndValidateMapLocations(): void {
        this.loading = true;

        // Create search criteria for maps with mapTypeId = 4
        const mapSearch = new MapSearch();
        mapSearch.accountId = this.accountId;
        mapSearch.records = 'active';
        mapSearch.mapTypeId = 4; // Classroom maps

        const tableSearch = new NzTableSearch<MapSearch>(mapSearch, 'name');
        tableSearch.pageSize = 1000; // Get all maps at once

        // Fetch maps and convert to locations
        const mapSubscription = this.mapService.getAllAtOnce(tableSearch).subscribe({
            next: data => {
                const emergencyMaps = data.data;

                // Convert maps to locations
                const locations = emergencyMaps.map((map: Map) => {
                    const location = new Location();
                    location.accountId = this.accountId;
                    location.name = StringHelper.trim(map.name);
                    return location;
                });

                // Validate the locations
                const validateSubscription = this.locationService.validate(locations).subscribe({
                    next: (validatedLocations: Location[]) => {
                        this.validatedData = validatedLocations;
                        this.validationFilter = this.validatedData.every(d => d.validationStatus === 'Valid') ? 'Valid' : 'Invalid';
                        this.currentStep = 1; // Move to validation step
                        this.loading = false;
                    },
                    error: error => {
                        console.error('Error validating locations:', error);
                        this.loading = false;
                    },
                });
                this.subscriptions.push(validateSubscription);
            },
            error: error => {
                console.error('Error fetching maps:', error);
                this.loading = false;
            },
        });
        this.subscriptions.push(mapSubscription);
    }

    getValidatedFilteredData(): Location[] {
        return this.validationFilter === 'All'
            ? this.validatedData
            : this.validatedData.filter(vd => vd.validationStatus === this.validationFilter);
    }

    onValidateAllChecked(checked: boolean): void {
        this.getValidatedFilteredData().forEach(vd => (vd.selectStatus = checked ? 'selected' : 'unselected'));
    }

    onValidateItemChecked(d: Location, checked: boolean): void {
        d.selectStatus = checked ? 'selected' : 'unselected';
    }

    getImportedFilteredData(): Location[] {
        return this.importFilter === 'All' ? this.importedData : this.importedData.filter(id => id.importStatus === this.importFilter);
    }

    updatedSelectedAction(location: Location, action: RecommendedAction): void {
        location.selectedAction = action;
        location.selectStatus = 'unselected';
    }

    prev(): void {
        if (this.currentStep <= 0) {
            return;
        }
        this.currentStep--;
        if (this.currentStep === 0) {
            this.fetchAndValidateMapLocations();
            return;
        }
    }

    next(): void {
        if (this.currentStep > 1) {
            return;
        }
        if (this.currentStep === 0) {
            this.currentStep++;
            return;
        }

        // if ready for importing
        const importSubscription = this.locationService.import(this.validatedData.filter(vd => vd.selectStatus === 'selected')).subscribe({
            next: (importedData: Location[]) => {
                this.importedData = importedData;
                this.importFilter = this.importedData.every(id => id.importStatus === 'Imported') ? 'Imported' : 'Rejected';
                this.currentStep++;
            },
            error: error => {
                console.error('Error importing locations:', error);
            },
        });
        this.subscriptions.push(importSubscription);
    }

    returnClicked(): void {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
    }
}
