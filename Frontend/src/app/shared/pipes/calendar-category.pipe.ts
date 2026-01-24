import { Pipe, PipeTransform } from '@angular/core';
import { convertCalendarCategoryToString } from 'src/app/models/types/schedule.type';

@Pipe({ name: 'calendarCategory' })
export class calendarCategoryPipe implements PipeTransform {
    transform(value: any, ...args: any[]) {
        return convertCalendarCategoryToString(value) || '';
    }
}
