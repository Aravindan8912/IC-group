import { Pipe, PipeTransform } from '@angular/core';
import { ContextualLogEntry } from '../../models/types/logs.type';

@Pipe({
    name: 'sortTimestampDesc',
})
export class SortTimestampDescPipe implements PipeTransform {
    transform(logs: ContextualLogEntry[] | any[]): ContextualLogEntry[] | any[] {
        if (!logs || !logs.length) return logs;

        return [...logs].sort((a, b) => {
            const dateA = new Date(a.timestamp);
            const dateB = new Date(b.timestamp);
            return dateB.getTime() - dateA.getTime();
        });
    }
}
