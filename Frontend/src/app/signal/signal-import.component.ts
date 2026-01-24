import { Component } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { SignalService } from './signal.service';
import { Signal } from '../models/signal';
import { Observable, of } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';

@Component({
    templateUrl: './signal-import.component.html',
})
export class SignalImportComponent {
    accountId: number;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: SignalService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.data['accountId']) || 0;
    }

    parseWorksheet = (worksheet: ExcelJS.Worksheet): Signal[] => {
        const signals: Signal[] = [];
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
                const signal = new Signal();
                signal.originalName = data[0];
                signal.name = data[1];
                signals.push(signal);
            }
        });
        return signals;
    };

    validateData = (signals: Signal[]): Observable<Signal[]> => {
        return of(signals);
    };

    importData = (signals: Signal[]): Observable<Signal[]> => {
        return this.service.import(this.accountId, signals);
    };

    onCompleted(): void {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
    }
}
