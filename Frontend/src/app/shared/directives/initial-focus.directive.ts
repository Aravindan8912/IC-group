import { AfterContentInit, Directive, ElementRef } from '@angular/core';

@Directive({
    selector: '[appInitialFocus]',
})
export class InitialFocusDirective implements AfterContentInit {
    constructor(private el: ElementRef) {}

    ngAfterContentInit(): void {
        setTimeout(() => this.el.nativeElement.focus(), 500);
    }
}
