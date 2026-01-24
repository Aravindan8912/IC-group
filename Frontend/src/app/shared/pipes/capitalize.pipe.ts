import { Pipe, PipeTransform } from '@angular/core';

@Pipe({ name: 'capitalize' })
export class CapitalizePipe implements PipeTransform {
    transform(values: string[], ...args: any[]) {
        return values.map((value) => `${value.charAt(0).toUpperCase()}${value.slice(1)}. `);
    }
}
