import { Component } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { LocationService } from './location.service';
import { Location } from '../models/location';
import { Observable } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { RecommendedAction } from '../models/types/recommended-action.type';
import { StringHelper } from '../utilities/string.helper';

@Component({
    templateUrl: './location-import.component.html',
})
export class LocationImportComponent {
    accountId: number;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: LocationService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
    }

    parseWorksheet = (worksheet: ExcelJS.Worksheet): Location[] => {
        const Locations: Location[] = [];
        let readingData = false;
        worksheet.eachRow({ includeEmpty: false }, row => {
            if (!readingData && (row.getCell(1).value?.toString() || '').trim().startsWith('Location Names')) {
                readingData = true;
            } else if (readingData) {
                const data: string[] = [];
                row.eachCell({ includeEmpty: true }, cell => {
                    data.push((cell.text || '').trim());
                });
                const location = new Location();
                location.accountId = this.accountId;
                location.name = StringHelper.trim(data[0]);
                Locations.push(location);
            }
        });
        return Locations;
    };

    validateData = (Locations: Location[]): Observable<Location[]> => {
        return this.service.validate(Locations);
    };

    updatedSelectedAction(Location: Location, action: RecommendedAction): void {
        Location.selectedAction = action;
        Location.selectStatus = 'unselected';
    }

    importData = (Locations: Location[]): Observable<Location[]> => {
        return this.service.import(Locations);
    };

    onCompleted(): void {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
    }
}
