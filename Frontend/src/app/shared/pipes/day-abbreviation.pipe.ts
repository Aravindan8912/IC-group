import { Pipe, PipeTransform } from '@angular/core';
import { Weekday } from 'src/app/models/types/schedule-days.type';

@Pipe({
    name: 'dayAbbreviation',
})
export class DayAbbreviationPipe implements PipeTransform {
    transform(value: Weekday): string {
        const dayName = Weekday[value];
        return dayName ? dayName.substring(0, 3).toUpperCase() : '';
    }
}
