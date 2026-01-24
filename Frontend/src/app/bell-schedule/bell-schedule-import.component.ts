import { Component } from '@angular/core';
import { NzUploadFile } from 'ng-zorro-antd/upload';
import * as ExcelJS from 'exceljs';
import { ScheduleHelper } from './bell-schedule.helper';
import { ExcelSchedule, ExcelSchedules } from '../models/types/schedule.type';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { BellScheduleService } from './bell-schedule.service';
import { StringHelper } from '../utilities/string.helper';
import { Account } from '../models/account';
import { Assert } from '../utilities/assert';
import { DateTimeHelper } from '../utilities/date-time.helper';

@Component({
    templateUrl: './bell-schedule-import.component.html',
})
export class BellScheduleImportComponent {
    currentStep = 0;
    private accountId = 0;
    private timeZoneId = 'America/Los_Angeles';

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: BellScheduleService,
        private message: NzNotificationService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        const account = this.activatedRoute.snapshot.parent?.parent?.data['school'] || new Account();
        if (account && Assert.isNotEmptyArray(account.addresses)) {
            this.timeZoneId = account.addresses[0].timeZoneId;
        }
    }

    beforeUpload = (file: NzUploadFile): boolean => {
        const fileReader = new FileReader();
        fileReader.readAsArrayBuffer(file as unknown as Blob);

        fileReader.onloadend = async () => {
            // read data from xlsx file
            const workbook = new ExcelJS.Workbook();
            if (fileReader.result instanceof ArrayBuffer) {
                await workbook.xlsx.load(fileReader.result);
            } else {
                const errorMsg = `Unable to read file`;
                console.log(errorMsg);
                return;
            }

            const worksheet = workbook.getWorksheet(1) || workbook.addWorksheet();
            let readingData = false;
            const excelSchedules: ExcelSchedules = { schedulePeriod: '', schedules: [] };
            let excelSchedule: ExcelSchedule = { heading: { name: '', weekDays: [] }, scheduleData: [] };
            worksheet.eachRow({ includeEmpty: false }, row => {
                if (!readingData && (row.getCell(1).value?.toString() || '').startsWith('Bell Schedule')) {
                    excelSchedules.schedulePeriod = (row.getCell(2).text || '').trim();
                } else if (row.getCell(1).value === 'Schedule') {
                    const values: string[] = [];
                    row.eachCell({ includeEmpty: false }, cell => {
                        values.push(cell.text);
                    });
                    values.forEach((v, index) => {
                        if (v === 'Schedule') {
                            excelSchedule = {
                                heading: {
                                    name: values[index + 1],
                                    weekDays: ScheduleHelper.extractWeekDays(values[index + 2] || ''),
                                },
                                scheduleData: [],
                            };
                            excelSchedules.schedules.push(excelSchedule);
                        }
                    });
                    readingData = true;
                } else if (readingData) {
                    const data: string[] = [];
                    row.eachCell({ includeEmpty: true }, cell => {
                        if (cell.value instanceof Date) {
                            data.push(
                                DateTimeHelper.convertTimeStringFormat(
                                    `${cell.value.getUTCHours()}:${cell.value.getUTCMinutes()}`,
                                    'HH:mm',
                                    'h:mm a'
                                )
                            );
                        } else {
                            data.push((cell.text || '').trim());
                        }
                    });
                    excelSchedule.scheduleData.push(StringHelper.trimEmptyStringsFromArray(data));
                }
            });
            const bellSchedules = ScheduleHelper.generateSchedulesFromExcel(excelSchedules);
            bellSchedules.forEach(bs => (bs.accountId = this.accountId));
            this.service.save(bellSchedules).subscribe({
                next: () => {
                    this.message.success(Messages.bellScheduleSaveSuccess, '', {
                        nzKey: 'key',
                    });

                    this.router.navigate(['../view'], { relativeTo: this.activatedRoute });
                },
            });
        };
        return false;
    };
}
