import { Component, ContentChild, ElementRef, HostListener } from '@angular/core';

@Component({
    selector: 'app-inline-edit',
    templateUrl: './inline-edit.component.html',
})
export class InlineEditComponent {
    editing = false;

    @ContentChild('textElement') textElementRef!: ElementRef;

    constructor(private elRef: ElementRef) {}

    @HostListener('document:click', ['$event'])
    handleClick(event: MouseEvent): void {
        const clickedInsideText = this.textElementRef?.nativeElement.contains(event.target);
        if (!this.elRef.nativeElement.contains(event.target) && !clickedInsideText) {
            this.editing = false;
        }
    }
}
