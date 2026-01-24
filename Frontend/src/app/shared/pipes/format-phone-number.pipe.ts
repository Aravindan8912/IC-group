import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'formatPhoneNumber',
})
export class FormatPhoneNumberPipe implements PipeTransform {
    transform(value: string): string {
        const phoneNumbers = value.split(', ');

        const formattedNumbers = phoneNumbers.map(phone => {
            // Extract the base phone number and the extension
            const [base, extension] = phone.split(' Ext. ');

            // Replace non-digits in the base number for the href attribute
            const hrefBase = base.replace(/\D/g, '');

            // Construct the href with "p" and extension if it exists
            const href = extension ? `${hrefBase}p${extension}` : hrefBase;

            return `<a href="tel:${href}" class="block no-underline hover:underline">
                <span class="whitespace-nowrap">${phone}</span>
              </a>`;
        });

        return formattedNumbers.join('');
    }
}
