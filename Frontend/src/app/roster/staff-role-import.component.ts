import { Component } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { StaffRoleService } from './staff-role.service';
import { StaffRole } from '../models/staff-role';
import { Observable, of } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';

@Component({
    templateUrl: './staff-role-import.component.html',
})
export class StaffRoleImportComponent {
    accountId: number;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: StaffRoleService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
    }

    parseWorksheet = (worksheet: ExcelJS.Worksheet): StaffRole[] => {
        const roles: StaffRole[] = [];
        let readingData = false;
        worksheet.eachRow({ includeEmpty: false }, row => {
            if (
                !readingData &&
                (row.getCell(1).value?.toString() || '').trim() === 'ICG' &&
                (row.getCell(2).value?.toString() || '').trim() === 'Client'
            ) {
                readingData = true;
            } else if (readingData) {
                const data: string[] = [];
                row.eachCell({ includeEmpty: true }, cell => {
                    data.push((cell.text || '').trim());
                });
                if (data[1] === '') {
                    return;
                }
                const role = new StaffRole();
                role.originalName = data[0];
                role.name = data[1];
                roles.push(role);
            }
        });
        return roles;
    };

    validateData = (roles: StaffRole[]): Observable<StaffRole[]> => {
        return of(roles);
    };

    importData = (roles: StaffRole[]): Observable<StaffRole[]> => {
        return this.service.import(this.accountId, roles);
    };

    onCompleted(): void {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
    }
}
