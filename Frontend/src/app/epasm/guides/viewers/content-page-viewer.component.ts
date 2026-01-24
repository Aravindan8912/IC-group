import { Component, OnChanges } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { ContentPage, ContentSection, defaultGuideSectionConfiguration } from 'src/app/models/types/guides.type';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { ContentPageEditorComponent } from '../editor/content-page-editor.component';
import { DomSanitizer } from '@angular/platform-browser';

@Component({
    selector: 'app-content-page-viewer',
    templateUrl: './content-page-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class ContentPageViewerComponent extends BaseSectionViewerComponent implements OnChanges {
    contentPage: ContentPage = {
        front: {
            title: '',
            content: '',
        },
        back: {
            title: '',
            content: '',
        },
    };

    constructor(
        private modalService: NzModalService,
        private sanitiizer: DomSanitizer
    ) {
        super();
    }

    ngOnChanges(): void {
        this.parseContentPage();
    }

    parseContentPage(): void {
        // Default content for new sections
        const defaultContentPage: ContentPage = {
            front: {
                title: '',
                content: '',
            },
            back: {
                title: '',
                content: '',
            },
        };

        if (this.section && this.section.data) {
            const sectionData = this.section.data as ContentPage;

            // Create merged content page with defaults for any missing properties
            this.contentPage = {
                front: {
                    title: sectionData.front?.title || defaultContentPage.front.title,
                    content: sectionData.front?.content || defaultContentPage.front.content,
                    safeContent: this.sanitiizer.bypassSecurityTrustHtml(sectionData.front?.content || defaultContentPage.front.content),
                },
                back: {
                    title: sectionData.back?.title || defaultContentPage.back.title,
                    content: sectionData.back?.content || defaultContentPage.back.content,
                    safeContent: this.sanitiizer.bypassSecurityTrustHtml(sectionData.back?.content || defaultContentPage.back.content),
                },
            };
        } else {
            // If there's no section data yet, use defaults
            this.contentPage = { ...defaultContentPage };
            this.contentPage.front.safeContent = this.sanitiizer.bypassSecurityTrustHtml(this.contentPage.front.content);
            this.contentPage.back.safeContent = this.sanitiizer.bypassSecurityTrustHtml(this.contentPage.back.content);
        }

        if (!this.guideConfiguration) {
            this.guideConfiguration = defaultGuideSectionConfiguration;
        }
    }

    editSection(sectionName: string): void {
        const sectionData = sectionName === 'Front' ? this.contentPage.front : this.contentPage.back;

        // Create modal config separately
        const modalConfig = {
            nzTitle: `Edit ${sectionName} Content - ${this.section.name}`,
            nzContent: ContentPageEditorComponent,
            nzWidth: '80%',
            nzData: {
                contentSection: sectionData,
                sectionName: sectionName,
                sectionId: this.section.id,
            },
            nzFooter: null, // Remove footer since we'll handle actions in the component
            nzOnOk: () => {
                // Modal will be closed by the editor component
            },
        };

        // Create the modal with proper type
        const modal: NzModalRef = this.modalService.create(modalConfig);

        // Subscribe to the editor output
        const instance = modal.getContentComponent();
        instance.sectionChange.subscribe((updatedSection: ContentSection | undefined) => {
            // If null was returned, user clicked Cancel
            if (updatedSection === undefined) {
                modal.destroy();
                return;
            }

            // Otherwise, process the updated section data
            if (sectionName === 'Front') {
                this.contentPage.front = updatedSection;
            } else {
                this.contentPage.back = updatedSection;
            }
            delete this.contentPage.front.safeContent; // Remove old safe content
            delete this.contentPage.back.safeContent; // Remove old safe content

            // Update the section with the new data
            this.section.data = this.contentPage as never;
            this.updateSection();
            modal.destroy();
        });
    }
}
