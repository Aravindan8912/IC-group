import { Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SiteStatusReportPersonnelStatus, SiteStatusReportPersonnelCategoryEntry } from '../models/types/site-status-report.type';

@Component({
    selector: 'app-personnel-status',
    templateUrl: './personnel-status.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => PersonnelStatusComponent),
            multi: true,
        },
    ],
})
export class PersonnelStatusComponent implements ControlValueAccessor {
    @Input() canCreateUpdateForms = false;
    value: SiteStatusReportPersonnelStatus = [];

    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-function
    private onChange = (value: SiteStatusReportPersonnelStatus) => {};
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    private onTouched = () => {};

    addEntry(): void {
        const newEntry: SiteStatusReportPersonnelCategoryEntry = {
            name: '',
            values: {
                absent: 0,
                injured: 0,
                sentToHospitalMedical: 0,
                dead: 0,
                missing: 0,
                releasedToParents: 0,
                beingSupervised: 0,
            },
        };

        this.value.push(newEntry);
        this.onValueChange();
    }

    removeEntry(index: number): void {
        this.value.splice(index, 1);
        this.onValueChange();
    }

    onValueChange(): void {
        // Convert all numeric values to ensure they are numbers, not strings
        const convertedValue = this.value.map(entry => ({
            ...entry,
            values: {
                absent: this.convertToNumber(entry.values.absent),
                injured: this.convertToNumber(entry.values.injured),
                sentToHospitalMedical: this.convertToNumber(entry.values.sentToHospitalMedical),
                dead: this.convertToNumber(entry.values.dead),
                missing: this.convertToNumber(entry.values.missing),
                releasedToParents: this.convertToNumber(entry.values.releasedToParents),
                beingSupervised: this.convertToNumber(entry.values.beingSupervised),
            },
        }));

        this.onChange(convertedValue);
        this.onTouched();
    }

    private convertToNumber(value: any): number {
        if (value === null || value === undefined || value === '') {
            return 0;
        }
        const num = typeof value === 'string' ? parseInt(value, 10) : value;
        return isNaN(num) ? 0 : num;
    }

    writeValue(value: SiteStatusReportPersonnelStatus): void {
        if (!value || value.length === 0) {
            this.value = this.createDefaultEntries();
        } else {
            this.value = value;
        }
    }

    private createDefaultEntries(): SiteStatusReportPersonnelStatus {
        const defaultCategories = ['Students', 'Site Staff', 'Others'];

        return defaultCategories.map(name => ({
            name,
            values: {
                absent: 0,
                injured: 0,
                sentToHospitalMedical: 0,
                dead: 0,
                missing: 0,
                releasedToParents: 0,
                beingSupervised: 0,
            },
        }));
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    registerOnChange(fn: any): void {
        this.onChange = fn;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    registerOnTouched(fn: any): void {
        this.onTouched = fn;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    setDisabledState(isDisabled: boolean): void {
        // Handle disabled state if needed
    }
}
