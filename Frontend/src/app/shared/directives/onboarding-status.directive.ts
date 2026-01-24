import { Directive, ElementRef, Input, OnInit } from '@angular/core';
import { OnboardingStatusEnum } from 'src/app/models/types/onboarding-status.type';

@Directive({
    selector: '[appOnboardingStatusTag]',
})
export class OnboardingStatusTagDirective implements OnInit {
    @Input() appOnboardingStatusTag: OnboardingStatusEnum | null | undefined = undefined;

    constructor(private el: ElementRef) {}

    ngOnInit(): void {
        this.setTagColor();
    }

    private setTagColor() {
        switch (this.appOnboardingStatusTag) {
            case OnboardingStatusEnum.Completed:
                this.el.nativeElement.className = `ant-tag ant-tag-green`;
                break;
            case OnboardingStatusEnum.InProgress:
                this.el.nativeElement.className = `ant-tag ant-tag-blue`;
                break;
            case OnboardingStatusEnum.Pending:
            default:
                this.el.nativeElement.className = `ant-tag ant-tag-orange`;
                break;
        }
    }
}
