import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Guide, GuideSection } from 'src/app/models/guide';
import { GuideTemplate, GuideSectionTemplate } from 'src/app/models/guide-template';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { EditorTypes } from 'src/app/models/types/guides.type';
import { GuideService } from '../guide.service';
import { AuthService } from 'src/app/auth/auth.service';
import { Account } from 'src/app/models/account';

@Component({
    selector: 'app-empp-viewer',
    templateUrl: './empp-viewer.component.html',
    styleUrls: ['./empp-viewer.component.less'],
})
export class EmppViewerComponent {
    @Input() guide!: Guide;
    @Input() sectionTemplates: GuideSection[] = [];
    @Input() guideTemplate: GuideTemplate | null = null;
    @Input() sectionTemplateMap: { [key: number]: GuideSectionTemplate } = {};
    @Output() sectionClick = new EventEmitter<number>();
    @Output() sectionListUpdated = new EventEmitter<Guide>();

    // Track if template is currently being dragged
    isDraggingTemplate = false;
    currentDraggedTemplateId: number | null = null;
    account: Account | null;

    constructor(
        private message: NzNotificationService,
        private guideService: GuideService,
        private authService: AuthService
    ) {
        this.account = this.authService.getCurrentAccountFromTree();
    }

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

    // Check if a template can be dropped on a specific section
    canDropTemplate = (index: number, item: any): boolean => {
        if (!this.guideTemplate || this.currentDraggedTemplateId === null) return false;

        const configSection = this.guideTemplate.configuration.sections.find(s => s.id === index + 1);
        if (!configSection || !configSection.swappable) return false;

        // If no allowedTemplateIds are specified, allow all templates
        if (!configSection.allowedTemplateIds || configSection.allowedTemplateIds.length === 0) {
            return true;
        }

        // Check if the template ID is in the allowed list
        return configSection.allowedTemplateIds.includes(this.currentDraggedTemplateId);
    };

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
    templateDragStarted(template: GuideSection): void {
        this.isDraggingTemplate = true;
        this.currentDraggedTemplateId = template.templateId;
    }

    // Handle template drag end
    templateDragEnded(): void {
        this.isDraggingTemplate = false;
        this.currentDraggedTemplateId = null;
    }

    // Check if a section is a valid drop zone for the currently dragged template
    isValidDropZone(index: number): boolean {
        if (!this.isDraggingTemplate || this.currentDraggedTemplateId === null) return false;
        if (!this.guideTemplate) return false;

        const configSection = this.guideTemplate.configuration.sections.find(s => s.id === index + 1);
        if (!configSection || !configSection.swappable) return false;

        // If no allowedTemplateIds are specified, allow all templates
        if (!configSection.allowedTemplateIds || configSection.allowedTemplateIds.length === 0) {
            return true;
        }

        // Check if the template ID is in the allowed list
        return configSection.allowedTemplateIds.includes(this.currentDraggedTemplateId);
    }

    // Determine the editor type for a section
    getEditorType(section: GuideSection): EditorTypes {
        if (!section) return EditorTypes.EmergencyMapContentPage;

        // Use the section template map passed from parent component
        const template = this.sectionTemplateMap[section.templateId];
        return template ? template.editorType : EditorTypes.EmergencyMapContentPage;
    }
}
