import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Guide, GuideSection } from 'src/app/models/guide';
import { GuideTemplate, GuideSectionTemplate } from 'src/app/models/guide-template';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CoverFrontSection, EditorTypes, getCoverTitle } from 'src/app/models/types/guides.type';
import { GuideService } from '../guide.service';

@Component({
    selector: 'app-guide-viewer',
    templateUrl: './guide-viewer.component.html',
    styleUrls: ['./guide-viewer.component.less'],
})
export class GuideViewerComponent {
    @Input() guide!: Guide;
    @Input() sectionTemplates: GuideSection[] = [];
    @Input() guideTemplate: GuideTemplate | null = null;
    @Input() sectionTemplateMap: { [key: number]: GuideSectionTemplate } = {};
    @Output() sectionClick = new EventEmitter<number>();
    @Output() sectionListUpdated = new EventEmitter<Guide>();

    // Track if template is currently being dragged
    isDraggingTemplate = false;

    constructor(
        private message: NzNotificationService,
        private guideService: GuideService
    ) {}

    // Check if a section can be swapped based on the guide template configuration
    swappable(index: number): boolean {
        if (!this.guideTemplate) return false;

        const configSection = this.guideTemplate.configuration.sections.find(s => s.id === index + 1);
        return configSection ? configSection.swappable : false;
    }

    isTemplateUsed(templateId: number): boolean {
        if (!this.guide || !this.guide.sections) return false;

        return this.guide.sections.some(section => section.templateId === templateId);
    }

    // Get all section drop list ids for connecting the template list
    getDropListIds(): string[] {
        if (!this.guide || !this.guide.sections) return [];

        return this.guide.sections
            .map((section, index) => (this.swappable(index) ? `section-${index}` : null))
            .filter(id => id !== null) as string[];
    }

    // Handle drop from template to template list (if templates are re orderable)
    drop(event: CdkDragDrop<GuideSection[]>) {
        if (event.previousContainer === event.container) {
            // Handle reordering within template list if needed
        }
    }

    // Handle drop on individual section boxes
    dropOnSection(event: CdkDragDrop<GuideSection[]>, sectionIndex: number) {
        // Only handle if dragging from templates to section box
        if (event.previousContainer !== event.container && event.previousContainer.id === 'templatesList') {
            // Get the guide section at the drop target
            const targetSection = this.guide?.sections[sectionIndex];

            // We already know it's swappable because we only enable cdkDropList on swappable sections
            if (this.guide && targetSection) {
                // Get the dragged template section
                const templateSection = event.previousContainer.data[event.previousIndex];

                // Create a new guide section from the template section
                this.guideService
                    .getGuideSectionTemplatesWithCustomizedNames(templateSection.id, this.guide.accountId)
                    .subscribe((customizedSectionTemplate: GuideSectionTemplate) => {
                        const newSection = new GuideSection();
                        newSection.name = templateSection.name;
                        newSection.guideId = this.guide.id;
                        newSection.sectionId = targetSection.sectionId; // Preserve the sectionId
                        // Preserve the template ID reference
                        newSection.templateId = (templateSection as any).templateId || templateSection.id;
                        newSection.data = customizedSectionTemplate.data; // Copy the data from the customized template section
                        // Replace the section at the target index
                        this.guide.sections[sectionIndex] = newSection;

                        this.message.info('Content section updated successfully', '', { nzKey: 'key' });

                        // Emit the updates to the parent component
                        this.sectionListUpdated.emit(this.guide);
                    });
            }
        }
    }

    onSectionClick(index: number): void {
        this.sectionClick.emit(index);
    }

    // Handle template drag start
    templateDragStarted(): void {
        this.isDraggingTemplate = true;
    }

    // Handle template drag end
    templateDragEnded(): void {
        this.isDraggingTemplate = false;
    }

    // Determine the editor type for a section
    getEditorType(section: GuideSection): EditorTypes {
        if (!section) return EditorTypes.ContentPage;

        // Use the section template map passed from parent component
        const template = this.sectionTemplateMap[section.templateId];
        return template ? template.editorType : EditorTypes.ContentPage;
    }

    getBackGroundColor(index: number): string {
        // Use the section template map passed from parent component
        const template = this.guideTemplate?.configuration.sections.find(s => s.id === index + 1);
        return template ? template.color : '#fff';
    }

    getCoverTitle(data: CoverFrontSection): string {
        return getCoverTitle(data);
    }
}
