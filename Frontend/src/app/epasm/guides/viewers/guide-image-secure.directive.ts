import { Directive, ElementRef, Input, OnInit } from '@angular/core';
import { GuideService } from '../guide.service';

@Directive({
    selector: '[appGuideImageSecure]',
})
export class GuideImageSecureDirective implements OnInit {
    @Input() appGuideImageSecure = '';

    constructor(
        private el: ElementRef,
        private guideService: GuideService
    ) {}

    ngOnInit(): void {
        if (this.appGuideImageSecure) {
            this.loadSecureImage(this.appGuideImageSecure);
        }
    }

    private loadSecureImage(url: string): void {
        this.guideService.getImage({ path: url }).subscribe({
            next: response => {
                if (response.path) {
                    this.el.nativeElement.src = response.path;
                }
            },
            error: () => {
                this.el.nativeElement.src = url;
            },
        });
    }
}
