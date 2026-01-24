import { Directive, ElementRef, Input, OnInit } from '@angular/core';
@Directive({
    selector: '[appRoleTag]',
})
export class RoleTagDirective implements OnInit {
    @Input() appRoleTag = 0;

    constructor(private el: ElementRef) {}

    ngOnInit(): void {
        this.setTagColor();
    }

    private setTagColor() {
        switch (this.appRoleTag) {
            case 1:
                this.el.nativeElement.className = `ant-tag ant-tag-red`;
                break;
            case 2:
                this.el.nativeElement.className = `ant-tag ant-tag-magenta`;
                break;
            case 3:
                this.el.nativeElement.className = `ant-tag ant-tag-volcano`;
                break;
            case 4:
                this.el.nativeElement.className = `ant-tag ant-tag-orange`;
                break;
            case 5:
                this.el.nativeElement.className = `ant-tag ant-tag-green`;
                break;
            case 6:
                this.el.nativeElement.className = `ant-tag ant-tag-cyan`;
                break;
            case 7:
                this.el.nativeElement.className = `ant-tag ant-tag-blue`;
                break;
            case 8:
                this.el.nativeElement.className = `ant-tag ant-tag-purple`;
                break;
            default:
                this.el.nativeElement.className = `ant-tag ant-tag-geekblue`;
        }
    }
}
