import { Component, OnInit } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import {
    CoverFrontSection,
    ParentEmergencyCoverPage,
    defaultGuideSectionConfiguration,
    getCoverTitle,
} from 'src/app/models/types/guides.type';
import { ParentEmergencyCoverPageEditorComponent } from '../editor/pe-cover-page-editor.component';

// Define CoverPage type structure

@Component({
    selector: 'app-pe-cover-page-viewer',
    templateUrl: './pe-cover-page-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class ParentEmergencyCoverPageViewerComponent extends BaseSectionViewerComponent implements OnInit {
    coverPage: ParentEmergencyCoverPage = {
        title: '',
        emblem: '',
        image: '',
        name: '',
        address: '',
        color1: '#90BBDB',
        color2: '#2177B6',
    };

    constructor(private modalService: NzModalService) {
        super();
    }

    ngOnInit(): void {
        this.parseCoverPage();
    }

    parseCoverPage(): void {
        // Default cover page content
        const defaultCoverPage: ParentEmergencyCoverPage = {
            title: '',
            emblem: '',
            image: '',
            name: '',
            address: '',
            color1: '#90BBDB',
            color2: '#2177B6',
        };

        if (this.section && this.section.data) {
            const sectionData = this.section.data as ParentEmergencyCoverPage;

            // Create merged cover page with defaults for any missing properties
            this.coverPage = {
                title: sectionData.title || defaultCoverPage.title,
                emblem: sectionData.emblem || defaultCoverPage.emblem,
                image: sectionData.image || defaultCoverPage.image,
                name: sectionData.name || defaultCoverPage.name,
                address: sectionData.address || defaultCoverPage.address,
                color1: sectionData.color1 || defaultCoverPage.color1,
                color2: sectionData.color2 || defaultCoverPage.color2,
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

    editCoverPage(): void {
        const modalConfig = {
            nzTitle: `Edit Cover Page`,
            nzContent: ParentEmergencyCoverPageEditorComponent,
            nzWidth: '80%',
            nzData: {
                contentSection: this.coverPage,
            },
            nzFooter: null,
            nzOnOk: () => {
                // Modal will be closed by the editor component
            },
        };

        const modal: NzModalRef = this.modalService.create(modalConfig);

        const instance = modal.getContentComponent();
        instance.dataChange.subscribe((updatedData: ParentEmergencyCoverPage | undefined) => {
            // If null was returned, user clicked Cancel
            if (updatedData === undefined) {
                modal.destroy();
                return;
            }

            this.coverPage = updatedData;
            this.section.data = this.coverPage as never;
            this.updateSection();
            modal.destroy();
        });
    }
}
