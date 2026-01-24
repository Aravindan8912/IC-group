import { Pipe, PipeTransform } from '@angular/core';
import { ContextualLogEntry } from '../../models/types/logs.type';

@Pipe({
    name: 'sortTimestampAsc',
})
export class SortTimestampAscPipe implements PipeTransform {
    transform(logs: ContextualLogEntry[] | any[]): ContextualLogEntry[] | any[] {
        if (!logs || !logs.length) return logs;

        return [...logs].sort((a, b) => {
            const dateA = new Date(a.timestamp);
            const dateB = new Date(b.timestamp);
            return dateA.getTime() - dateB.getTime();
        });
    }
}
