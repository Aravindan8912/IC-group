import { PipeTransform, Pipe } from '@angular/core';

@Pipe({ name: 'titleCaseHyphen' })
export class TitleCaseHyphenPipe implements PipeTransform {
    transform(value: string) {
        if (!value) return value;

        // Replace hyphens with spaces and capitalize the following letter
        let transformed = value.replace(/-([a-z])/gi, (match, p1) => ' ' + p1.toUpperCase());

        // Capitalize the first character of the string if it's not uppercase
        transformed = transformed.charAt(0).toUpperCase() + transformed.slice(1);

        return transformed;
    }
}
