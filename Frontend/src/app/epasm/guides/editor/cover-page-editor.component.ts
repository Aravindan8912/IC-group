import { Component, EventEmitter, Inject, Output } from '@angular/core';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { NzUploadFile } from 'ng-zorro-antd/upload';
import { CoverFrontSection, getCoverTitle } from 'src/app/models/types/guides.type';

interface ModalData {
    coverFrontSection: CoverFrontSection;
    sectionId: number;
}

@Component({
    selector: 'app-cover-page-editor',
    templateUrl: './cover-page-editor.component.html',
})
export class CoverPageEditorComponent {
    @Output() dataChange = new EventEmitter<CoverFrontSection>();

    coverData: CoverFrontSection;
    originalData: CoverFrontSection;
    sectionId: number;
    uploadAction = ''; // Empty string as we'll handle the file conversion directly

    constructor(@Inject(NZ_MODAL_DATA) private data: ModalData) {
        // Store original data
        this.originalData = { ...data.coverFrontSection };
        // Create a copy for editing
        this.coverData = { ...data.coverFrontSection };
        this.sectionId = data.sectionId;
    }

    save(): void {
        this.dataChange.emit(this.coverData);
    }

    cancel(): void {
        // Emit undefined to indicate cancellation
        this.dataChange.emit(undefined);
    }

    revertChanges(): void {
        // Reset to original values
        this.coverData = { ...this.originalData };
    }

    beforeUpload = (file: NzUploadFile): boolean => {
        // Convert image to base64 string
        this.convertFileToBase64(file);
        return false; // Prevent automatic upload
    };

    handleImageChange(info: any): void {
        // This is handled by beforeUpload
    }

    removeImage(): void {
        this.coverData.emblem = '';
    }

    onCustomTitleToggle(isCustom: boolean): void {
        if (!isCustom) {
            // When switching to default title (isCustomTitle = false), copy name to title
            this.coverData.title = this.coverData.name || '';
        }
    }

    getCoverTitle(data: CoverFrontSection): string {
        return getCoverTitle(data);
    }

    private convertFileToBase64(file: NzUploadFile): void {
        const reader = new FileReader();
        reader.onload = (e: any) => {
            this.coverData.emblem = e.target.result;
        };
        reader.readAsDataURL(file as any);
    }
}
