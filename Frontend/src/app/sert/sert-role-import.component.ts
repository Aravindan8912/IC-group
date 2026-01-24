import { Component } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { SertRoleService } from './sert-role.service';
import { SertRole } from '../models/sert-role';
import { Observable, of } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { SertGroupNames } from '../models/types/sert.type';
import { Assert } from '../utilities/assert';

@Component({
    templateUrl: './sert-role-import.component.html',
})
export class SertRoleImportComponent {
    accountId: number;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: SertRoleService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.data['accountId']) || 0;
    }

    parseWorksheet = (worksheet: ExcelJS.Worksheet): SertRole[] => {
        const roles: SertRole[] = [];
        let readingData = false;
        const groupNames = Object.keys(SertGroupNames).map(sgn => sgn.toUpperCase());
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
                if (groupNames.findIndex(gn => gn === data[1]) >= 0) {
                    return;
                }
                const role = new SertRole();
                role.originalName = data[0];
                role.name = data[1];
                role.autoFillRules =
                    data.filter((v, i) => i >= 7 && Assert.isNotEmptyString(v)).map(v => ({ priority: 0, position: v })) || [];
                role.autoFillRules.forEach((v, i) => (v.priority = i + 1));
                roles.push(role);
            }
        });
        return roles;
    };

    validateData = (roles: SertRole[]): Observable<SertRole[]> => {
        return of(roles);
    };

    importData = (roles: SertRole[]): Observable<SertRole[]> => {
        return this.service.import(this.accountId, roles);
    };

    onCompleted(): void {
        this.router.navigate(['../roles'], { relativeTo: this.activatedRoute });
    }
}
