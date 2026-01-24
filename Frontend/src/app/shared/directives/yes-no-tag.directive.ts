import { Directive, ElementRef, Input, OnInit } from '@angular/core';
@Directive({
    selector: '[appYesNoTag]',
})
export class YesNoTagDirective implements OnInit {
    @Input() appYesNoTag = false;

    constructor(private el: ElementRef) {}

    ngOnInit(): void {
        this.setTagColor();
    }

    private setTagColor() {
        this.el.nativeElement.className = `ant-tag ant-tag-${this.appYesNoTag ? 'green' : 'red'}`;
    }
}
