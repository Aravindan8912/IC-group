import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Weekday } from '../models/types/schedule-days.type';
import { ExcelSchedules, ScheduleTemplateType, ScheduleType } from '../models/types/schedule.type';
import { BellSchedule } from '../models/bell-schedule';
import { DateTimeHelper } from '../utilities/date-time.helper';

export class ScheduleHelper {
    static generateSchedule(templateType: ScheduleTemplateType): ScheduleType {
        switch (templateType) {
            case 'regular':
                return {
                    columns: ['Start', 'End'],
                    rows: [
                        { name: '1', times: ['09:00', '10:00'] },
                        { name: '2', times: ['10:00', '10:30'] },
                        { name: '3', times: ['10:30', '11:00'] },
                    ],
                };
            case 'modified':
                return { columns: [], rows: [] };
            case 'early-release':
                return { columns: [], rows: [] };
            case 'custom':
            default:
                return { columns: [], rows: [] };
        }
    }

    static generateForm(fb: FormBuilder, bellSchedule: Partial<BellSchedule>): FormGroup {
        const schedule = bellSchedule.schedule || ScheduleHelper.generateSchedule('custom');
        const formGroup = fb.group({
            id: [bellSchedule.id || null],
            accountId: [bellSchedule.accountId],
            type: [bellSchedule.type || ''],
            name: [bellSchedule.name || ''],
            scheduleDaysMask: [bellSchedule.scheduleDaysMask || Weekday.WorkingDays],
            schedule: fb.group({
                columns: fb.array(schedule.columns.map(column => fb.control(column, Validators.required))),
                rows: fb.array(
                    schedule.rows.map(row =>
                        fb.group({
                            name: [row.name, Validators.required],
                            times: fb.array(row.times.map(time => fb.control(time, Validators.required))),
                        })
                    )
                ),
            }),
        });
        return formGroup;
    }

    static addRow(fb: FormGroup): void {
        (fb.get('rows') as FormArray).push(
            new FormGroup({
                name: new FormControl('Activity'),
                times: new FormArray((fb.get('columns')?.value || []).map(() => new FormControl('00:00', Validators.required))),
            })
        );
    }

    static deleteRow(fb: FormGroup, rowAtIndex: number) {
        (fb.controls['rows'] as FormArray).removeAt(rowAtIndex);
    }

    static addColumn(fb: FormGroup): void {
        (fb.get('columns') as FormArray).push(new FormControl('Column Name'));
        (fb.get('rows') as FormArray).controls.forEach(row => {
            const rowFg = row as FormGroup;
            (rowFg.get('times') as FormArray).push(new FormControl('00:00'));
        });
    }

    static deleteColumn(fb: FormGroup, columnAtIndex: number) {
        (fb.controls['rows'] as FormArray).controls.forEach(row => {
            const rowFg = row as FormGroup;
            const timesFa = rowFg.controls['times'] as FormArray;
            timesFa.removeAt(columnAtIndex);
        });
        (fb.controls['columns'] as FormArray).removeAt(columnAtIndex);
    }

    static generateSchedulesFromExcel(excelSchedules: ExcelSchedules): BellSchedule[] {
        const bSchedules: BellSchedule[] = [];

        excelSchedules.schedules.forEach(s => {
            const bSchedule: BellSchedule = new BellSchedule();
            bSchedule.name = s.heading.name;
            bSchedule.type = excelSchedules.schedulePeriod;
            bSchedule.scheduleDaysMask = s.heading.weekDays.reduce(
                (mask, day) => mask | ScheduleHelper.getWeekdayEnumValue(day),
                Weekday.None
            );
            bSchedule.schedule = { columns: [], rows: [] };
            bSchedule.schedule.columns = s.scheduleData[0].filter(c => c !== 'Period');
            s.scheduleData
                .filter((sd, index) => index > 0)
                .forEach(sd => {
                    bSchedule.schedule.rows.push({
                        name: sd[0],
                        times: sd.filter((v, i) => i > 0),
                    });
                });

            bSchedules.push(bSchedule);
        });

        return bSchedules;
    }

    static getWeekdayEnumValue(day: string): Weekday {
        switch (day) {
            case 'Mon':
                return Weekday.Monday;
            case 'Tue':
                return Weekday.Tuesday;
            case 'Wed':
                return Weekday.Wednesday;
            case 'Thu':
                return Weekday.Thursday;
            case 'Fri':
                return Weekday.Friday;
            case 'Sat':
                return Weekday.Saturday;
            case 'Sun':
                return Weekday.Sunday;
            default:
                return Weekday.None;
        }
    }

    static extractWeekDays(value: string): string[] {
        const weekdayMapping: { [key: string]: string } = {
            M: 'Mon',
            T: 'Tue',
            W: 'Wed',
            Th: 'Thu',
            F: 'Fri',
            S: 'Sat',
            U: 'Sun',
        };
        const pattern = /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|M|T|W|F|S)\b/g;
        const matches = value.match(pattern);
        return matches ? matches.map(match => weekdayMapping[match] || match) : [];
    }
}
