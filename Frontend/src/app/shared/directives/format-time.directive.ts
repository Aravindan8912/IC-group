import { Directive, HostListener, ElementRef } from '@angular/core';
import { format, parse } from 'date-fns';

@Directive({
    selector: '[appFormatTime]',
})
export class FormatTimeDirective {
    constructor(private el: ElementRef) {}

    @HostListener('blur') onBlur() {
        // Parse the input value to a Date object
        const parsedDate = parse(this.el.nativeElement.value, 'hh:mm a', new Date());

        // Format the parsed date to h:mm a
        const formattedDate = format(parsedDate, 'h:mm a');

        this.el.nativeElement.value = formattedDate;
    }
}
