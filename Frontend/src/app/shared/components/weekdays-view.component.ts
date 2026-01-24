import { Component, Input } from '@angular/core';
import { ScheduleDaysMaskType, Weekday, isDayInSchedule } from 'src/app/models/types/schedule-days.type';

@Component({
    selector: 'app-weekdays-view',
    templateUrl: './weekdays-view.component.html',
})
export class WeekdaysViewComponent {
    @Input() weekdayMask: ScheduleDaysMaskType = Weekday.WorkingDays;
    weekdayValues: Weekday[] = Object.values(Weekday).filter(
        v => typeof v === 'number' && v !== Weekday.Sunday && v !== Weekday.None && v !== Weekday.All && v !== Weekday.WorkingDays
    ) as Weekday[];
    weekdayKeys: string[] = this.weekdayValues.map(v => Weekday[v]);
    Weekday = Weekday;

    isDaySelected(day: Weekday): boolean {
        return isDayInSchedule(this.weekdayMask, day);
    }
}
