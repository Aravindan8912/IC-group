import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import {
    AbstractControl,
    ControlValueAccessor,
    FormArray,
    FormControl,
    FormGroup,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    Validator,
} from '@angular/forms';
import { ScheduleType } from '../models/types/schedule.type';
import { Assert } from '../utilities/assert';
import { Subscription } from 'rxjs';
import { ScheduleHelper } from './bell-schedule.helper';

@Component({
    selector: 'app-schedule-edit',
    templateUrl: './schedule-edit.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: ScheduleEditComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: ScheduleEditComponent,
            multi: true,
        },
    ],
})
export class ScheduleEditComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() formGroup!: FormGroup;
    private subscription!: Subscription;

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: ScheduleType) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    get columns(): FormArray {
        return this.formGroup.get('columns') as FormArray;
    }

    get rows(): FormArray {
        return this.formGroup.get('rows') as FormArray;
    }

    getTimeArray(row: AbstractControl): FormArray {
        return (row as FormArray).get('times') as FormArray;
    }

    ngOnInit(): void {
        this.subscription = this.formGroup.valueChanges.subscribe(value => {
            this.onChange(value);
        });
    }

    ngOnDestroy(): void {
        this.subscription.unsubscribe();
    }

    writeValue(value: ScheduleType) {
        if (Assert.isNotNull(value)) {
            this.formGroup.patchValue(value);
        }
    }

    registerOnChange(fn: (value: ScheduleType) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    validate({ value }: FormControl) {
        return !this.formGroup || this.formGroup.valid ? null : { invalidSchedule: 'Schedule is invalid', value };
    }

    addRow() {
        ScheduleHelper.addRow(this.formGroup);
    }

    addColumn() {
        ScheduleHelper.addColumn(this.formGroup);
    }

    deleteRow(rowAtIndex: number) {
        ScheduleHelper.deleteRow(this.formGroup, rowAtIndex);
    }

    deleteColumn(columnAtIndex: number) {
        ScheduleHelper.deleteColumn(this.formGroup, columnAtIndex);
    }
}
