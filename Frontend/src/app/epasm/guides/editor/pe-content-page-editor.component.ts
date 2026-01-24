import { Component, EventEmitter, Inject, Output } from '@angular/core';
import { ParentEmergencyContentPage } from 'src/app/models/types/guides.type';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DEFAULT_QUILL_CONFIG, getPlainTextFromQuill } from '../quill-config';
import { QuillModules } from 'ngx-quill';

interface ParentEmergencyModalData {
    contentSection: ParentEmergencyContentPage;
    sectionName: string;
    sectionId: number;
}

@Component({
    selector: 'app-pe-content-page-editor',
    template: `
        <div class="content-page-editor p-4">
            <div class="text-xs mb-4">
                The text content for this section fits exactly in the printed slot of the guide. You are welcome to change it, but make sure
                to stick to the maximum character length.
            </div>

            <nz-alert
                *ngIf="getCurrentLength() > maxContentLength"
                nzType="warning"
                nzShowIcon
                nzMessage="Content length exceeds limit"
                nzDescription="The content of the selected section is too long for this slot in the chart, move it to a different slot or review and edit the content."
                class="mb-4">
            </nz-alert>

            <div class="mb-4">
                <label for="title" class="block font-medium mb-1">Subtitle</label>
                <input nz-input id="title" [(ngModel)]="contentSection.title" placeholder="Enter Subtitle" class="w-full" />
            </div>

            <div class="mb-4">
                <div class="flex justify-between mb-1">
                    <label for="content" class="block font-medium mb-1">Content</label>
                    <span>
                        <span
                            [ngClass]="{
                                'text-red-500': getCurrentLength() > maxContentLength,
                                'text-green-500': getCurrentLength() <= maxContentLength
                            }"
                            >{{ getCurrentLength() }}</span
                        >/{{ maxContentLength }} characters
                    </span>
                </div>
                <quill-editor
                    id="content"
                    [modules]="quillModules"
                    [(ngModel)]="quillContent"
                    placeholder="Enter content"
                    class="w-full"
                    style="height: 300px; margin-bottom: 15px;"></quill-editor>
            </div>

            <div class="flex flex-col md:flex-row md:justify-between mt-6">
                <button
                    nz-button
                    nzType="default"
                    nzDanger
                    nz-popconfirm
                    nzPopconfirmTitle="Are you sure you want to revert all changes?"
                    nzPopconfirmPlacement="top"
                    (nzOnConfirm)="revertChanges()">
                    Revert Changes
                </button>
                <div class="mt-2 md:mt-0">
                    <button nz-button nzType="default" class="mr-2" (click)="cancel()">Cancel</button>
                    <button nz-button nzType="primary" (click)="save()" [disabled]="getRemainingChars() < 0">Save</button>
                </div>
            </div>
        </div>
    `,
})
export class ParentEmergencyContentPageEditorComponent {
    @Output() sectionChange = new EventEmitter<ParentEmergencyContentPage>();

    contentSection: ParentEmergencyContentPage;
    originalSection: ParentEmergencyContentPage;
    sectionName: string;
    sectionId: number;
    maxContentLength = 2000;

    // Quill editor configuration
    quillModules: QuillModules = DEFAULT_QUILL_CONFIG;
    quillContent = '';

    constructor(@Inject(NZ_MODAL_DATA) private data: ParentEmergencyModalData) {
        // Store original data
        this.originalSection = { ...data.contentSection };
        // Create a copy for editing
        this.contentSection = { ...data.contentSection };
        this.sectionName = data.sectionName;
        this.sectionId = data.sectionId;

        // Initialize quill content with the section content
        if (this.contentSection.content) {
            this.quillContent = this.contentSection.content;
        }
    }

    save(): void {
        this.contentSection.content = getPlainTextFromQuill(this.quillContent);
        // Only allow saving if within character limit
        if (this.getRemainingChars() >= 0) {
            this.sectionChange.emit(this.contentSection);
        }
    }

    cancel(): void {
        // Emit an event that we can listen to in the parent component
        // Pass null to indicate cancellation (no changes should be applied)
        this.sectionChange.emit();
    }

    revertChanges(): void {
        // Reset to original values
        this.contentSection.title = this.originalSection.title;
        this.contentSection.content = this.originalSection.content;

        // Reset quill content
        if (this.contentSection.content) {
            this.quillContent = this.contentSection.content;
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
        return this.contentSection.content?.length || 0;
    }
}
