import { Component, Input } from '@angular/core';
import * as ExcelJS from 'exceljs';
import { Observable, of } from 'rxjs';
import { TrainingParticipant } from '../models/training';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { StringHelper } from '../utilities/string.helper';
import { TrainingService } from './training.service';
import { Assert } from '../utilities/assert';

@Component({
    templateUrl: './participants-import.component.html',
})
export class ParticipantsImportComponent {
    @Input() accountId!: number;
    participants: TrainingParticipant[] = [];

    constructor(
        private modalref: NzModalRef,
        private service: TrainingService
    ) {}

    parseWorksheet = (worksheet: ExcelJS.Worksheet): TrainingParticipant[] => {
        let readingData = false;
        worksheet.eachRow({ includeEmpty: false }, row => {
            if (!readingData && (row.getCell(1).value?.toString() || '').startsWith('School:')) {
                const schoolName = (row.getCell(1).value || '').toString().replace('School: ', '').trim();
                console.log(schoolName);
            } else if (!readingData && row.getCell(1).value === 'First Name') {
                readingData = true;
            } else if (readingData) {
                const data: string[] = [];
                row.eachCell({ includeEmpty: true }, cell => {
                    if (cell.type === ExcelJS.ValueType.Hyperlink) {
                        data.push((cell.hyperlink || '').trim().replace('mailto:', ''));
                    } else {
                        data.push((cell.text || '').trim());
                    }
                });
                const participant = new TrainingParticipant();
                participant.name = `${data[0]} ${data[1]}`;
                participant.organization = data[2];
                participant.position = data[3];
                participant.telephone = Assert.isEmptyString(data[4])
                    ? ''
                    : StringHelper.formatTelephoneNumberAndExtension({ telephoneNumber: data[4], extension: '' });
                this.participants.push(participant);
            }
        });
        return this.participants;
    };

    validateData = (participants: TrainingParticipant[]): Observable<TrainingParticipant[]> => {
        return of(participants);
    };

    importData = (participants: TrainingParticipant[]): Observable<TrainingParticipant[]> => {
        return this.service.associateParticipants(participants.filter(p => p.selectStatus === 'selected'));
    };

    onCompleted(selectedParticipants: TrainingParticipant[]): void {
        this.modalref.close(selectedParticipants);
    }
}
