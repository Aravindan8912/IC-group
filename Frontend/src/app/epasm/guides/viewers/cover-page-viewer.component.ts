import { Component, OnInit } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { CoverPageEditorComponent } from '../editor/cover-page-editor.component';
import { ContentPageEditorComponent } from '../editor/content-page-editor.component';
import {
    ContentSection,
    CoverFrontSection,
    CoverPage,
    defaultGuideSectionConfiguration,
    getCoverTitle,
} from 'src/app/models/types/guides.type';

// Define CoverPage type structure

@Component({
    selector: 'app-cover-page-viewer',
    templateUrl: './cover-page-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class CoverPageViewerComponent extends BaseSectionViewerComponent implements OnInit {
    coverPage: CoverPage = {
        front: {
            isCustomTitle: false,
            name: '',
            title: '',
            subTitle: 'School Emergency Reference Guide',
            emblem: '',
            textColor: '#ffffff',
            backgroundColor: '#01136f',
        },
        back: {
            title: '',
            content: '',
        },
    };

    constructor(private modalService: NzModalService) {
        super();
    }

    ngOnInit(): void {
        this.parseCoverPage();
    }

    parseCoverPage(): void {
        // Default cover page content
        const defaultCoverPage: CoverPage = {
            front: {
                isCustomTitle: false,
                name: '',
                title: '',
                subTitle: 'School Emergency Reference Guide',
                emblem: '',
                textColor: '#ffffff',
                backgroundColor: '#01136f',
            },
            back: {
                title: '',
                content: '',
            },
        };

        if (this.section && this.section.data) {
            const sectionData = this.section.data as CoverPage;

            // Create merged cover page with defaults for any missing properties
            this.coverPage = {
                front: {
                    isCustomTitle: sectionData.front?.isCustomTitle ?? defaultCoverPage.front.isCustomTitle,
                    name: sectionData.front?.name || defaultCoverPage.front.name,
                    title: sectionData.front?.title || defaultCoverPage.front.title,
                    subTitle: sectionData.front?.subTitle || defaultCoverPage.front.subTitle,
                    emblem: sectionData.front?.emblem || defaultCoverPage.front.emblem,
                    textColor: sectionData.front?.textColor || defaultCoverPage.front.textColor,
                    backgroundColor: sectionData.front?.backgroundColor || defaultCoverPage.front.backgroundColor,
                },
                back: {
                    title: sectionData.back?.title || defaultCoverPage.back.title,
                    content: sectionData.back?.content || defaultCoverPage.back.content,
                },
            };
        } else {
            // If there's no section data yet, use defaults
            this.coverPage = { ...defaultCoverPage };
        }

        if (!this.guideConfiguration) {
            this.guideConfiguration = defaultGuideSectionConfiguration;
        }
    }

    getCoverTitle(data: CoverFrontSection): string {
        return getCoverTitle(data);
    }

    editSection(sectionName: string): void {
        if (sectionName === 'Front') {
            this.editFrontCover();
        } else {
            this.editBackCover();
        }
    }

    editFrontCover(): void {
        const modalConfig = {
            nzTitle: `Edit Front Cover - ${this.section.name}`,
            nzContent: CoverPageEditorComponent,
            nzWidth: '80%',
            nzData: {
                coverFrontSection: this.coverPage.front,
                sectionId: this.section.id,
            },
            nzFooter: null,
            nzOnOk: () => {
                // Modal will be closed by the editor component
            },
        };

        const modal: NzModalRef = this.modalService.create(modalConfig);

        const instance = modal.getContentComponent();
        instance.dataChange.subscribe((updatedData: CoverFrontSection | undefined) => {
            // If null was returned, user clicked Cancel
            if (updatedData === undefined) {
                modal.destroy();
                return;
            }

            this.coverPage.front = updatedData;
            this.section.data = this.coverPage as never;
            this.updateSection();
            modal.destroy();
        });
    }

    editBackCover(): void {
        const modalConfig = {
            nzTitle: `Edit Back Cover - ${this.section.name}`,
            nzContent: ContentPageEditorComponent,
            nzWidth: '80%',
            nzData: {
                contentSection: this.coverPage.back,
                sectionName: 'Back',
                sectionId: this.section.id,
            },
            nzFooter: null,
            nzOnOk: () => {
                // Modal will be closed by the editor component
            },
        };

        const modal: NzModalRef = this.modalService.create(modalConfig);

        const instance = modal.getContentComponent();
        instance.sectionChange.subscribe((updatedSection: ContentSection | undefined) => {
            // If null was returned, user clicked Cancel
            if (updatedSection === undefined) {
                modal.destroy();
                return;
            }

            this.coverPage.back = updatedSection;
            this.section.data = this.coverPage as never;
            this.updateSection();
            modal.destroy();
        });
    }
}
