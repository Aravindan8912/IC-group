import { Component, EventEmitter, Inject, Output } from '@angular/core';
import { ParentEmergencyCoverPage } from 'src/app/models/types/guides.type';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { NzUploadFile } from 'ng-zorro-antd/upload';

interface ParentEmergencyModalData {
    contentSection: ParentEmergencyCoverPage;
}

@Component({
    selector: 'app-pe-cover-page-editor',
    templateUrl: './pe-cover-page-editor.component.html',
})
export class ParentEmergencyCoverPageEditorComponent {
    @Output() dataChange = new EventEmitter<ParentEmergencyCoverPage | undefined>();

    coverData: ParentEmergencyCoverPage;
    originalData: ParentEmergencyCoverPage;
    uploadAction = ''; // Empty string as we'll handle the file conversion directly

    constructor(@Inject(NZ_MODAL_DATA) private data: ParentEmergencyModalData) {
        // Store original data
        this.originalData = { ...data.contentSection };
        // Create a copy for editing
        this.coverData = { ...data.contentSection };

        // Set  "color1": "#90BBDB","color2": "#2177B6" in case of undefined colors in both original and editing data
        if (!this.originalData.color1) {
            this.originalData.color1 = '#90BBDB';
        }
        if (!this.originalData.color2) {
            this.originalData.color2 = '#2177B6';
        }
        if (!this.coverData.color1) {
            this.coverData.color1 = '#90BBDB';
        }
        if (!this.coverData.color2) {
            this.coverData.color2 = '#2177B6';
        }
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

    revertDefaultColors(): void {
        this.coverData.color1 = '#90BBDB';
        this.coverData.color2 = '#2177B6';
    }

    beforeUploadEmblem = (file: NzUploadFile): boolean => {
        // Convert emblem image to base64 string
        this.convertFileToBase64(file);
        return false; // Prevent automatic upload
    };

    handleEmblemChange(info: any): void {
        // This is handled by beforeUploadEmblem
    }

    removeEmblem(): void {
        this.coverData.emblem = '';
    }

    private convertFileToBase64(file: NzUploadFile): void {
        const reader = new FileReader();
        reader.onload = (e: any) => {
            this.coverData.emblem = e.target.result;
        };
        reader.readAsDataURL(file as any);
    }
}
