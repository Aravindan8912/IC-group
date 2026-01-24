import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
    name: 'formatEmail',
})
export class FormatEmailPipe implements PipeTransform {
    transform(value: string): string {
        const emails = value.split(', ');

        const formattedEmails = emails.map(email => {
            return `<a href="mailto:${email}" class="block no-underline hover:underline">
                <span class="whitespace-nowrap">${email}</span>
              </a>`;
        });

        return formattedEmails.join('');
    }
}
