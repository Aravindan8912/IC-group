import { Component } from '@angular/core';
import { NG_VALUE_ACCESSOR, NG_VALIDATORS, ControlValueAccessor } from '@angular/forms';
import { ScheduleDaysMaskType, Weekday, addDay, isDayInSchedule, removeDay } from 'src/app/models/types/schedule-days.type';

@Component({
    selector: 'app-weekdays-selector',
    templateUrl: './weekdays-selector.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: WeekdaysSelectorComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: WeekdaysSelectorComponent,
            multi: true,
        },
    ],
})
export class WeekdaysSelectorComponent implements ControlValueAccessor {
    weekdayMask: ScheduleDaysMaskType = Weekday.WorkingDays;
    weekdayValues: Weekday[] = Object.values(Weekday).filter(
        v => typeof v === 'number' && v !== Weekday.Sunday && v !== Weekday.None && v !== Weekday.All && v !== Weekday.WorkingDays
    ) as Weekday[];
    weekdayKeys: string[] = this.weekdayValues.map(v => Weekday[v]);
    Weekday = Weekday;

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: ScheduleDaysMaskType) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    writeValue(value: ScheduleDaysMaskType) {
        this.weekdayMask = value;
    }

    registerOnChange(fn: (value: ScheduleDaysMaskType) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    isDaySelected(day: Weekday): boolean {
        return isDayInSchedule(this.weekdayMask, day);
    }

    toggleDay(day: Weekday): void {
        this.weekdayMask = this.isDaySelected(day) ? removeDay(this.weekdayMask, day) : addDay(this.weekdayMask, day);
        this.onChange(this.weekdayMask);
    }
}
