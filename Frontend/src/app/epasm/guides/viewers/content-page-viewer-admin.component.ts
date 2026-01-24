import { Component, Inject } from '@angular/core';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { GuideSectionTemplate } from '../../../models/guide-template';
import { ContentPage } from '../../../models/types/guides.type';

interface ModalData {
    template: GuideSectionTemplate;
}

@Component({
    selector: 'app-content-page-viewer-admin',
    template: `
        <div class="section-viewer content-page-viewer">
            <div class="mt-2 grid grid-cols-1 gap-6">
                <!-- Front Content -->
                <ng-container
                    *ngTemplateOutlet="sectionTemplate; context: { section: contentPage.front, sectionName: 'Front' }"></ng-container>

                <!-- Back Content -->
                <ng-container
                    *ngTemplateOutlet="sectionTemplate; context: { section: contentPage.back, sectionName: 'Back' }"></ng-container>
            </div>
        </div>

        <!-- Section Template with Header and Content -->
        <ng-template #sectionTemplate let-section="section" let-sectionName="sectionName">
            <div>
                <div class="flex justify-between mb-4">
                    <h4 class="text-lg font-semibold">{{ sectionName }}</h4>
                </div>
                <div class="border border-solid border-gray-200 p-6">
                    <h5 class="text-lg font-bold mb-2">{{ section?.title || 'No Title' }}</h5>
                    <div class="prose columns-2" [innerHTML]="getSafeContent(section)"></div>
                    <div *ngIf="!section?.content" class="text-gray-400 italic">No content available</div>
                </div>
            </div>
        </ng-template>
    `,
})
export class ContentPageViewerAdminComponent {
    contentPage: ContentPage = { front: { title: '', content: '' }, back: { title: '', content: '' } };

    constructor(
        @Inject(NZ_MODAL_DATA) public data: ModalData,
        private sanitizer: DomSanitizer
    ) {
        this.parseTemplateData();
    }

    private parseTemplateData(): void {
        if (this.data.template.data) {
            this.contentPage = this.data.template.data as ContentPage;
        }
    }

    getSafeContent(section: any): SafeHtml {
        return this.sanitizer.bypassSecurityTrustHtml(section?.content || '');
    }
}
