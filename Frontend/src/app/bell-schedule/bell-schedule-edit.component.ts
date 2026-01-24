import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NzTableSearch, NzTableData } from '../utilities/nz-table.adapter';
import { NumberHelper } from '../utilities/number.helper';
import { BellScheduleService } from './bell-schedule.service';
import { BellScheduleSearch, BellSchedule } from '../models/bell-schedule';
import { AbstractControl, FormArray, FormBuilder, FormGroup } from '@angular/forms';
import { ScheduleTemplateType } from '../models/types/schedule.type';
import { ScheduleHelper } from './bell-schedule.helper';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';

@Component({
    templateUrl: './bell-schedule-edit.component.html',
})
export class BellScheduleEditComponent implements OnInit {
    tableSearch: NzTableSearch<BellScheduleSearch> = new NzTableSearch<BellScheduleSearch>(new BellScheduleSearch(), 'id');
    tableData: NzTableData<BellSchedule> = new NzTableData<BellSchedule>();
    bellScheduleForm!: FormGroup;
    bellSchedulesFormArray!: FormArray;
    accountId!: number;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private fb: FormBuilder,
        private service: BellScheduleService,
        private message: NzNotificationService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.tableSearch.search.accountId = this.accountId;
        this.bellSchedulesFormArray = this.fb.array([]);
        this.bellScheduleForm = this.fb.group({
            bellSchedulesFormArray: this.bellSchedulesFormArray,
        });
    }

    ngOnInit(): void {
        this.refresh();
    }

    refresh(): void {
        this.service.getAllAtOnce(this.tableSearch).subscribe((tableData: NzTableData<BellSchedule>) => {
            this.tableData = tableData;
            this.tableData.data.forEach(bs => this.bellSchedulesFormArray.push(ScheduleHelper.generateForm(this.fb, bs)));
        });
    }

    getScheduleForm(control: AbstractControl): FormGroup {
        return (control as FormGroup).controls['schedule'] as FormGroup;
    }

    isExpandedSchedule(control: AbstractControl): boolean {
        return (control.value as BellSchedule).schedule.columns.length > 2;
    }

    onSelect(templateType: ScheduleTemplateType) {
        const schedule = ScheduleHelper.generateSchedule(templateType);
        this.bellSchedulesFormArray.push(
            ScheduleHelper.generateForm(this.fb, {
                accountId: this.accountId,
                schedule: schedule,
                type: templateType,
            })
        );
    }

    deleteSchedule(scheduleAtIndex: number) {
        const bellScheduleForm = this.bellSchedulesFormArray.controls[scheduleAtIndex] as FormGroup;
        if (!bellScheduleForm.value.id) {
            this.bellSchedulesFormArray.removeAt(scheduleAtIndex);
            return;
        }
        this.service.delete(bellScheduleForm.value.id).subscribe(() => {
            this.message.success(Messages.bellScheduleSaveSuccess, '', {
                nzKey: 'key',
            });
            this.bellSchedulesFormArray.removeAt(scheduleAtIndex);
            if (this.bellSchedulesFormArray.controls.length <= 0) {
                this.router.navigate(['../view'], { relativeTo: this.activatedRoute });
            }
        });
    }

    save() {
        this.service.save(this.bellSchedulesFormArray.value).subscribe({
            next: () => {
                this.message.success(Messages.bellScheduleSaveSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../view'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.bellScheduleForm),
        });
    }
}
