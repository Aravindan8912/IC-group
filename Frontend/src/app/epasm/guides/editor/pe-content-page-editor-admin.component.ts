import { Component, EventEmitter, Inject, Output } from '@angular/core';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DEFAULT_QUILL_CONFIG, getPlainTextFromQuill } from '../quill-config';
import { QuillModules } from 'ngx-quill';
import { GuideSectionTemplate } from '../../../models/guide-template';
import { ParentEmergencyContentPage } from '../../../models/types/guides.type';

interface ModalData {
    template: GuideSectionTemplate;
    sectionType: 'front' | 'back';
}

@Component({
    selector: 'app-pe-content-page-editor-admin',
    template: `
        <div class="p-6">
            <div class="mb-4 flex text-xs text-gray-600 p-3 bg-yellow-50 border border-yellow-200 rounded">
                <span nz-icon nzType="info-circle" class="mr-2 text-yellow-600"></span>
                <div>
                    This is a global template that affects all guides using this template. Changes will be applied to future guide
                    generations. <br />The text content for this section fits exactly in the printed slot of the guide. You are welcome to
                    change it, but make sure to stick to the maximum character length.
                </div>
            </div>

            <nz-alert
                *ngIf="getCurrentLength() > maxContentLength"
                nzType="warning"
                nzShowIcon
                nzMessage="Content length exceeds limit"
                nzDescription="The content is too long for this template slot. Please reduce the content length."
                class="mb-4">
            </nz-alert>

            <div class="mb-6">
                <label for="title" class="block text-sm font-medium text-gray-700 mb-2">Subtitle</label>
                <input nz-input id="title" [(ngModel)]="currentSection.title" placeholder="Enter Subtitle" class="w-full" />
            </div>

            <div class="mb-6">
                <div class="flex justify-between items-center mb-2">
                    <label for="content" class="block text-sm font-medium text-gray-700">Content</label>
                    <span class="text-sm">
                        <span
                            [ngClass]="{
                                'text-red-500': getCurrentLength() > maxContentLength,
                                'text-green-500': getCurrentLength() <= maxContentLength
                            }"
                            >{{ getCurrentLength() }}</span
                        >
                        <span class="text-gray-500">/{{ maxContentLength }} characters</span>
                    </span>
                </div>
                <quill-editor
                    id="content"
                    [modules]="quillModules"
                    [(ngModel)]="quillContent"
                    placeholder="Enter content"
                    class="w-full bg-white border border-gray-300 rounded"
                    style="height: 300px; margin-bottom: 15px">
                </quill-editor>
            </div>

            <div class="flex justify-between items-center pt-4 border-t border-gray-200">
                <button
                    nz-button
                    nzType="default"
                    nzDanger
                    nz-popconfirm
                    nzPopconfirmTitle="Are you sure you want to revert all changes?"
                    nzPopconfirmPlacement="top"
                    (nzOnConfirm)="revertChanges()"
                    class="flex items-center">
                    <span nz-icon nzType="reload" class="mr-1"></span>
                    Revert Changes
                </button>
                <div class="flex gap-2">
                    <button nz-button nzType="default" (click)="cancel()" class="flex items-center">
                        <span nz-icon nzType="close" class="mr-1"></span>
                        Cancel
                    </button>
                    <button nz-button nzType="primary" (click)="save()" [disabled]="getRemainingChars() < 0" class="flex items-center">
                        <span nz-icon nzType="save" class="mr-1"></span>
                        Save Template
                    </button>
                </div>
            </div>
        </div>
    `,
})
export class ParentEmergencyContentPageEditorAdminComponent {
    @Output() templateChange = new EventEmitter<GuideSectionTemplate | undefined>();

    currentSection: ParentEmergencyContentPage;
    originalSection: ParentEmergencyContentPage;
    maxContentLength = 2000;

    // Quill editor configuration
    quillModules: QuillModules = DEFAULT_QUILL_CONFIG;
    quillContent = '';

    constructor(@Inject(NZ_MODAL_DATA) public data: ModalData) {
        // Initialize content page if it doesn't exist
        if (!this.data.template.data) {
            this.data.template.data = { title: '', content: '' } as never;
        }

        const contentPage = this.data.template.data as ParentEmergencyContentPage;
        const sectionData = contentPage;

        // Store original data
        this.originalSection = { ...sectionData };
        // Create a copy for editing
        this.currentSection = { ...sectionData };

        // Initialize quill content
        if (this.currentSection.content) {
            this.quillContent = this.currentSection.content;
        }
    }

    save(): void {
        this.currentSection.content = getPlainTextFromQuill(this.quillContent);

        // Only allow saving if within character limit
        if (this.getRemainingChars() >= 0) {
            // Update the template data
            const updatedTemplate = { ...this.data.template };
            updatedTemplate.data = this.currentSection as never;

            this.templateChange.emit(updatedTemplate);
        }
    }

    cancel(): void {
        this.templateChange.emit(undefined);
    }

    revertChanges(): void {
        // Reset to original values
        this.currentSection.title = this.originalSection.title;
        this.currentSection.content = this.originalSection.content;

        // Reset quill content
        if (this.currentSection.content) {
            this.quillContent = this.currentSection.content;
        } else {
            this.quillContent = '';
        }
    }

    getRemainingChars(): number {
        return this.maxContentLength - this.getCurrentLength();
    }

    getCurrentLength(): number {
        if (this.quillContent) {
            return getPlainTextFromQuill(this.quillContent).length;
        }
        return this.currentSection.content?.length || 0;
    }
}
