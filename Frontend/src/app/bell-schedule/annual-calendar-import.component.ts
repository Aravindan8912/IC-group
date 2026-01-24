import { Component } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { CalendarDate, ImportableCalenderDate, convertStringToCalendarCategory } from '../models/types/schedule.type';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { Assert } from '../utilities/assert';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { AccountCalendar } from '../models/account-calendar';
import { Observable, map, of } from 'rxjs';
import { AccountCalendarService } from './account-calendar.service';

@Component({
    templateUrl: './annual-calendar-import.component.html',
})
export class AnnualCalendarImportComponent {
    currentStep = 0;
    private accountId = 0;
    private calenderYear = '';

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: AccountCalendarService
    ) {
        this.accountId = this.activatedRoute.snapshot.parent?.params['clientId'] || 0;
        if (this.accountId <= 0) {
            this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        }
        if (this.accountId <= 0) {
            this.accountId = 300000;
        }
    }

    parseWorksheet = (worksheet: ExcelJS.Worksheet): ImportableCalenderDate[] => {
        let readingData = false;
        const dates: CalendarDate[] = [];
        worksheet.eachRow({ includeEmpty: false }, row => {
            if (!readingData && (row.getCell(1).value?.toString() || '').startsWith('School Year')) {
                this.calenderYear = (row.getCell(1).value?.toString() || '').replace('School Year:', '').replace(/[ ]/g, '');
            } else if (row.getCell(1).value === 'Category:') {
                readingData = true;
            } else if (readingData) {
                const category = convertStringToCalendarCategory((row.getCell(1).text || '').replace(/[ :/]/g, ''));
                let value = '';
                if (row.getCell(2).value && row.getCell(2).value instanceof Date) {
                    // Use the normalizeExcelDate method to handle timezone issues properly
                    const excelDate = row.getCell(2).value as Date;
                    const normalizedDate = DateTimeHelper.normalizeExcelDate(excelDate);
                    value = DateTimeHelper.formatDate(normalizedDate);
                } else {
                    value = (row.getCell(2).text || '').replace(/[ ]/g, '');
                }
                if (category && Assert.isNotEmptyString(value)) {
                    dates.push({ category, value });
                }
            }
        });
        const importableDates: ImportableCalenderDate[] = dates.map(d => ({
            ...d,
            validationStatus: 'Valid',
            validationMessages: [],
            selectStatus: 'unselected',
            importStatus: null,
        }));
        return importableDates;
    };

    validateData = (dates: ImportableCalenderDate[]): Observable<ImportableCalenderDate[]> => {
        return of(dates);
    };

    importData = (dates: ImportableCalenderDate[]): Observable<ImportableCalenderDate[]> => {
        const accountCalendar = new AccountCalendar();
        accountCalendar.accountId = this.accountId;
        accountCalendar.calendar = {
            calenderYear: this.calenderYear,
            dates: dates.map(d => ({ category: d.category, value: d.value })),
        };

        return this.service.save(accountCalendar).pipe(
            map(ac =>
                ac.calendar.dates.map(d => ({
                    ...d,
                    validationStatus: 'Valid',
                    validationMessages: [],
                    selectStatus: 'selected',
                    importStatus: 'Imported',
                }))
            )
        );
    };

    onCompleted(): void {
        this.router.navigate(['../calendar'], { relativeTo: this.activatedRoute });
    }
}
