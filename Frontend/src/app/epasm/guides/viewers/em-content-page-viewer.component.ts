import { Component, OnChanges } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { ContentSection, EmergencyMapContentPage, defaultGuideSectionConfiguration } from 'src/app/models/types/guides.type';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { DomSanitizer } from '@angular/platform-browser';
import { EmergencyMapContentPageEditorComponent } from '../editor/em-content-page-editor.component';

@Component({
    selector: 'app-em-content-page-viewer',
    templateUrl: './em-content-page-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class EmergencyMapContentPageViewerComponent extends BaseSectionViewerComponent implements OnChanges {
    contentPage: EmergencyMapContentPage = {
        icon: '',
        title: '',
        content: '',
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
        const defaultContentPage: EmergencyMapContentPage = {
            icon: '',
            title: '',
            content: '',
        };

        if (this.section && this.section.data) {
            const sectionData = this.section.data as EmergencyMapContentPage;

            // Create merged content page with defaults for any missing properties
            this.contentPage = {
                icon: sectionData.icon || defaultContentPage.icon,
                title: sectionData.title || defaultContentPage.title,
                content: sectionData.content || defaultContentPage.content,
                safeContent: this.sanitiizer.bypassSecurityTrustHtml(sectionData.content || defaultContentPage.content),
            };
        } else {
            // If there's no section data yet, use defaults
            this.contentPage = { ...defaultContentPage };
            this.contentPage.safeContent = this.sanitiizer.bypassSecurityTrustHtml(this.contentPage.content);
        }

        if (!this.guideConfiguration) {
            this.guideConfiguration = defaultGuideSectionConfiguration;
        }
    }

    editSection(): void {
        const sectionData = this.contentPage;

        // Create modal config separately
        const modalConfig = {
            nzTitle: `Edit Content - ${this.section.name}`,
            nzContent: EmergencyMapContentPageEditorComponent,
            nzWidth: '80%',
            nzData: {
                contentSection: sectionData,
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
            this.contentPage = updatedSection as EmergencyMapContentPage;
            delete this.contentPage.safeContent; // Remove old safe content

            // Update the section with the new data
            this.section.data = this.contentPage as never;
            this.updateSection();
            modal.destroy();
        });
    }
}
