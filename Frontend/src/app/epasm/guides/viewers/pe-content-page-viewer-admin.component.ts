import { Component, Inject } from '@angular/core';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { GuideSectionTemplate } from '../../../models/guide-template';
import { ParentEmergencyContentPage } from '../../../models/types/guides.type';

interface ModalData {
    template: GuideSectionTemplate;
}

@Component({
    selector: 'app-pe-content-page-viewer-admin',
    template: `
        <div class="section-viewer content-page-viewer">
            <div class="mt-2 grid grid-cols-1 gap-6">
                <div>
                    <div class="border border-solid border-gray-200 p-6">
                        <h5 class="text-lg font-bold mb-2">{{ contentPage.title || 'No Title' }}</h5>
                        <div class="prose" [innerHTML]="getSafeContent(contentPage)"></div>
                        <div *ngIf="!contentPage?.content" class="text-gray-400 italic">No content available</div>
                    </div>
                </div>
            </div>
        </div>
    `,
})
export class ParentEmergencyContentPageViewerAdminComponent {
    contentPage: ParentEmergencyContentPage = { image: '', title: '', content: '' };

    constructor(
        @Inject(NZ_MODAL_DATA) public data: ModalData,
        private sanitizer: DomSanitizer
    ) {
        this.parseTemplateData();
    }

    private parseTemplateData(): void {
        if (this.data.template.data) {
            this.contentPage = this.data.template.data as ParentEmergencyContentPage;
        }
    }

    getSafeContent(section: any): SafeHtml {
        return this.sanitizer.bypassSecurityTrustHtml(section?.content || '');
    }
}
