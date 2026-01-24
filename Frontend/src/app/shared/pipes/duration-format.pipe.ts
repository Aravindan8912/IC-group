import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'durationFormat',
})
export class DurationFormatPipe implements PipeTransform {
    transform(minutes: number): string {
        if (!minutes && minutes !== 0) {
            return '';
        }

        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;

        if (hours === 0) {
            return `${remainingMinutes} minute${remainingMinutes !== 1 ? 's' : ''}`;
        } else if (remainingMinutes === 0) {
            return `${hours} hour${hours !== 1 ? 's' : ''}`;
        } else {
            return `${hours} hour${hours !== 1 ? 's' : ''} ${remainingMinutes} minute${remainingMinutes !== 1 ? 's' : ''}`;
        }
    }
}
