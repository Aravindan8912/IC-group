import { Component } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { EmergencyNumberService } from './emergency-number.service';
import { EmergencyNumber } from '../models/emergency-number';
import { Observable } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { RecommendedAction } from '../models/types/recommended-action.type';

@Component({
    templateUrl: './emergency-number-import.component.html',
})
export class EmergencyNumberImportComponent {
    accountId: number;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: EmergencyNumberService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
    }

    parseWorksheet = (worksheet: ExcelJS.Worksheet): EmergencyNumber[] => {
        const emergencyNumbers: EmergencyNumber[] = [];
        let readingData = false;
        let sortOrder = 0;
        worksheet.eachRow({ includeEmpty: false }, row => {
            if (
                !readingData &&
                (row.getCell(1).value?.toString() || '').trim().startsWith('Entity:') &&
                (row.getCell(2).value?.toString() || '').trim().startsWith('Contact Number:')
            ) {
                readingData = true;
                sortOrder = 0;
            } else if (readingData) {
                sortOrder++;
                const data: string[] = [];
                row.eachCell({ includeEmpty: true }, cell => {
                    data.push((cell.text || '').trim());
                });
                const emergencyNumber = new EmergencyNumber();
                emergencyNumber.accountId = this.accountId;
                emergencyNumber.serviceName = data[0];
                emergencyNumber.category = '';
                emergencyNumber.sortOrder = sortOrder;
                emergencyNumber.telephones = [data[1]];
                emergencyNumbers.push(emergencyNumber);
            }
        });
        return emergencyNumbers;
    };

    validateData = (emergencyNumbers: EmergencyNumber[]): Observable<EmergencyNumber[]> => {
        return this.service.validate(emergencyNumbers);
    };

    updatedSelectedAction(emergencyNumber: EmergencyNumber, action: RecommendedAction): void {
        emergencyNumber.selectedAction = action;
        emergencyNumber.selectStatus = 'unselected';
    }

    importData = (emergencyNumbers: EmergencyNumber[]): Observable<EmergencyNumber[]> => {
        return this.service.import(emergencyNumbers);
    };

    onCompleted(): void {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
    }
}
