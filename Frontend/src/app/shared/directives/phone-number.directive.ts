import { Directive, ElementRef, HostListener } from '@angular/core';
import { AsYouType, parsePhoneNumber } from 'libphonenumber-js';

@Directive({
    selector: '[appPhoneNumber]',
})
export class PhoneNumberDirective {
    constructor(private el: ElementRef) {}

    @HostListener('input')
    onInput() {
        this.el.nativeElement.value = new AsYouType('US').input(this.el.nativeElement.value);
    }

    @HostListener('blur')
    onBlur() {
        try {
            const phoneNumber = parsePhoneNumber(this.el.nativeElement.value, 'US');
            this.el.nativeElement.value = new AsYouType('US').input(phoneNumber.nationalNumber);
        } catch (error) {}
    }
}
