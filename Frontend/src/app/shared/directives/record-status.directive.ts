import { Directive, ElementRef, Input, OnInit } from '@angular/core';
import { isDate } from 'date-fns/esm';

@Directive({
    selector: '[appRecordStatusTag]',
})
export class RecordStatusTagDirective implements OnInit {
    @Input() appRecordStatusTag: Date | null | undefined = undefined;

    constructor(private el: ElementRef) {}

    ngOnInit(): void {
        this.setTagColor();
    }

    private setTagColor() {
        if (isDate(this.appRecordStatusTag)) {
            this.el.nativeElement.className = `ant-tag ant-tag-red`;
        } else {
            this.el.nativeElement.className = `ant-tag ant-tag-green`;
        }
    }
}
