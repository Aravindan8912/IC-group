import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Guide, GuideSection } from 'src/app/models/guide';
import { GuideTemplate, GuideSectionTemplate } from 'src/app/models/guide-template';
import { AuthService } from 'src/app/auth/auth.service';
import { Account } from 'src/app/models/account';
import { ParentEmergencyContentPage, ParentEmergencyCoverPage } from 'src/app/models/types/guides.type';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ParentEmergencyPhotoUploadComponent } from '../editor/pe-photo-upload.component';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
    selector: 'app-pepb-viewer',
    templateUrl: './pepb-viewer.component.html',
    styleUrls: ['./pepb-viewer.component.less'],
})
export class PepbViewerComponent {
    @Input() guide!: Guide;
    @Input() sectionTemplates: GuideSection[] = [];
    @Input() guideTemplate: GuideTemplate | null = null;
    @Input() sectionTemplateMap: { [key: number]: GuideSectionTemplate } = {};
    @Output() sectionClick = new EventEmitter<number>();
    @Output() sectionUpdated = new EventEmitter<GuideSection>();

    // Track if template is currently being dragged
    isDraggingTemplate = false;
    account: Account | null;

    constructor(
        private authService: AuthService,
        private modalService: NzModalService,
        private sanitizer: DomSanitizer
    ) {
        this.account = this.authService.getCurrentAccountFromTree();
    }

    onSectionClick(index: number): void {
        this.sectionClick.emit(index);
    }

    customizeImage(index: number, event: MouseEvent): void {
        event.stopPropagation();
        const section = this.guide.sections[index];
        const content = section.data as ParentEmergencyContentPage;

        const modal = this.modalService.create({
            nzTitle: 'Change Photo',
            nzContent: ParentEmergencyPhotoUploadComponent,
            nzWidth: '60%',
            nzFooter: null,
            nzData: {
                currentImagePath: content.image,
            },
        });

        const componentInstance = modal.getContentComponent();
        if (componentInstance) {
            componentInstance.currentImagePath = content.image;
            componentInstance.imageSelected.subscribe((imagePath: string) => {
                content.image = imagePath;
                this.sectionUpdated.emit(section);
            });
        }
    }

    /**
     * Gets the image data URL for a specific section
     * @param sectionIndex The index of the section to get image from
     * @returns Image data URL if available, otherwise undefined
     */
    getSectionImage(sectionIndex: number): string | undefined {
        const section = this.guide?.sections[sectionIndex];
        if (section && section.data) {
            const content = section.data as ParentEmergencyContentPage;
            return content.image;
        }
        return undefined;
    }

    /**
     * Gets the safe HTML content for a specific section
     * @param sectionIndex The index of the section to get content from
     * @returns Safe HTML content if available, otherwise an empty string
     */
    getSafeContent(sectionIndex: number): string | SafeHtml {
        const section = this.guide?.sections[sectionIndex];
        if (section && section.data) {
            const content = section.data as ParentEmergencyContentPage;
            return this.sanitizer.bypassSecurityTrustHtml('<div class="text-xs">' + (content.content || '') + '</div>');
        }
        return '';
    }

    /**
     * Gets the name and address of the school formatted for display
     * @returns Formatted string with school name and address
     */
    getSchoolNameAndAddress(): string {
        const section = this.guide?.sections[0];
        if (section && section.data) {
            const content = section.data as ParentEmergencyCoverPage;
            return content.name + '<br /><div class="text-sm font-normal">' + content.address + '</div>';
        }
        return '';
    }

    /**
     * Gets the emblem URL for the school if available, otherwise undefined
     * @returns The emblem URL for the school if available, otherwise undefined
     */
    getSchoolEmblem(): string | undefined {
        const section = this.guide?.sections[0];
        if (section && section.data) {
            const content = section.data as ParentEmergencyCoverPage;
            return content.emblem;
        }
        return undefined;
    }

    getColor1(): string {
        const section = this.guide?.sections[0];
        if (section && section.data) {
            const content = section.data as ParentEmergencyCoverPage;
            return content.color1 || '#90BBDB';
        }
        return '#90BBDB';
    }

    getColor2(): string {
        const section = this.guide?.sections[0];
        if (section && section.data) {
            const content = section.data as ParentEmergencyCoverPage;
            return content.color2 || '#2177B6';
        }
        return '#2177B6';
    }
}
