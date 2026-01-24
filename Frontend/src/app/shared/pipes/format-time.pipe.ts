import { Pipe, PipeTransform } from '@angular/core';
import { format } from 'date-fns';

@Pipe({
    name: 'formatTimeString',
})
export class FormatTimeStringPipe implements PipeTransform {
    transform(value: string | null): string {
        // Check if the string is in HH:mm:ss format then return as a h:mm AM/PM format
        if (value) {
            const [hours, minutes] = value.split(':');
            if (hours && minutes) {
                const date = new Date();
                date.setHours(parseInt(hours, 10));
                date.setMinutes(parseInt(minutes, 10));
                return format(date, 'h:mm a');
            }
        }
        return '';
    }
}
