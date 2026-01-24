import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'lineBreak' })
export class LineBreakPipe implements PipeTransform {
    transform(values: string[], ...args: any[]) {
        return values.join('<br/>');
    }
}
