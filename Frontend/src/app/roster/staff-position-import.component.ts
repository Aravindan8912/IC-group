import { Component } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { StaffPositionService } from './staff-position.service';
import { StaffPosition } from '../models/staff-position';
import { Observable, of } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';

@Component({
    templateUrl: './staff-position-import.component.html',
})
export class StaffPositionImportComponent {
    accountId: number;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: StaffPositionService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.data['accountId']) || 0;
    }

    parseWorksheet = (worksheet: ExcelJS.Worksheet): StaffPosition[] => {
        const roles: StaffPosition[] = [];
        let readingData = false;
        worksheet.eachRow({ includeEmpty: false }, row => {
            if (
                !readingData &&
                (row.getCell(1).value?.toString() || '').trim() === 'ICG' &&
                (row.getCell(2).value?.toString() || '').trim() === 'Client (Ex.)'
            ) {
                readingData = true;
            } else if (readingData) {
                const data: string[] = [];
                row.eachCell({ includeEmpty: true }, cell => {
                    data.push((cell.text || '').trim());
                });

                const role = new StaffPosition();
                role.originalName = data[0];
                role.name = data[1];
                roles.push(role);
            }
        });
        return roles;
    };

    validateData = (roles: StaffPosition[]): Observable<StaffPosition[]> => {
        return of(roles);
    };

    importData = (roles: StaffPosition[]): Observable<StaffPosition[]> => {
        return this.service.import(this.accountId, roles);
    };

    onCompleted(): void {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
    }
}
