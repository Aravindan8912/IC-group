import { PipeTransform, Pipe } from '@angular/core';

@Pipe({ name: 'titlecaseSpace' })
export class TitleCaseSpacePipe implements PipeTransform {
    transform(value: string) {
        // Insert space between a lowercase letter followed by an uppercase letter, a number, or special characters
        value = value.replace(/([a-z])([A-Z0-9$])/g, '$1 $2');

        // Insert space between a sequence of uppercase letters followed by an uppercase letter and lowercase letter
        value = value.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');

        // Insert space before a number or special character that follows uppercase letters
        value = value.replace(/([A-Z])(\d|\$)/g, '$1 $2');

        return value;
    }
}
