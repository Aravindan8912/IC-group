import { Component, Inject } from '@angular/core';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { NzUploadChangeParam } from 'ng-zorro-antd/upload';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { PremadeGuideService } from './premade-guide.service';
import { PremadeGuide } from 'src/app/models/premade-guide';
import { GuideTypes } from 'src/app/models/types/guides.type';
import * as urls from 'src/app/utilities/urls';

interface PremadeGuideUploadData {
    accountId: number;
    guideType: GuideTypes;
}

@Component({
    selector: 'app-premade-guide-upload',
    templateUrl: './premade-guide-upload.component.html',
})
export class PremadeGuideUploadComponent {
    uploadUrl = urls.PremadeGuideUrls.uploadFile;
    accountId: number;
    guideType: GuideTypes;
    guideName = '';
    selectedFileName = '';
    selectedFileSize = '';
    uploadedFilePath = '';
    isUploading = false;
    isSaving = false;

    constructor(
        private modal: NzModalRef,
        private premadeGuideService: PremadeGuideService,
        private notification: NzNotificationService,
        @Inject(NZ_MODAL_DATA) private data: PremadeGuideUploadData
    ) {
        this.accountId = data.accountId;
        this.guideType = data.guideType;
    }

    handleUploadChange(info: NzUploadChangeParam): void {
        console.log('Upload change:', info.file.status, info.file);
        if (info.file.status === 'uploading') {
            this.isUploading = true;
        } else if (info.file.status === 'done') {
            this.isUploading = false;
            console.log('Upload response:', info.file.response);
            if (info.file.response && info.file.response.key) {
                // Set the uploaded file path from response
                this.uploadedFilePath = info.file.response.key;
                this.selectedFileName = info.file.name;
                this.selectedFileSize = this.formatFileSize(info.file.size || 0);

                // Auto-populate guide name from file name if not set
                if (!this.guideName) {
                    this.guideName = info.file.name.replace(/\.pdf$/i, '');
                }

                this.notification.success('Success', 'File uploaded successfully');
            } else {
                console.error('No key in response:', info.file.response);
                this.notification.error('Error', 'Upload response missing file key');
            }
        } else if (info.file.status === 'error') {
            this.isUploading = false;
            console.error('Upload failed:', info.file.error, info.file.response);
            this.notification.error('Error', 'Failed to upload file: ' + (info.file.error || 'Unknown error'));
        }
    }

    formatFileSize(bytes: number): string {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
    }

    removeFile(): void {
        // Delete file from S3 if it was uploaded
        if (this.uploadedFilePath) {
            this.premadeGuideService.deletePdf({ path: this.uploadedFilePath }).subscribe({
                next: () => {
                    console.log('File deleted successfully from S3');
                    this.selectedFileName = '';
                    this.selectedFileSize = '';
                    this.uploadedFilePath = '';
                },
                error: error => {
                    console.error('Error deleting file from S3:', error);
                },
            });
        } else {
            this.selectedFileName = '';
            this.selectedFileSize = '';
            this.uploadedFilePath = '';
        }
    }

    canSave(): boolean {
        return !!this.guideName.trim() && !!this.uploadedFilePath && !this.isUploading && !this.isSaving;
    }

    save(): void {
        if (!this.canSave()) {
            return;
        }

        this.isSaving = true;

        // Create PremadeGuide object
        const premadeGuide = new PremadeGuide();
        premadeGuide.accountId = this.accountId;
        premadeGuide.guideType = this.guideType;
        premadeGuide.name = this.guideName.trim();
        premadeGuide.filePath = this.uploadedFilePath;

        // Call create service
        this.premadeGuideService.create(premadeGuide).subscribe({
            next: (createdGuide: PremadeGuide) => {
                this.isSaving = false;
                this.notification.success('Success', `Premade ${this.getItemLabel()} created successfully`);
                this.modal.destroy({ success: true, guide: createdGuide });
            },
            error: error => {
                this.isSaving = false;
                console.error(`Error creating premade ${this.getItemLabel()}:`, error);
                this.notification.error('Error', `Failed to create premade ${this.getItemLabel()}`);
            },
        });
    }

    cancel(): void {
        // Delete uploaded file if user cancels without saving
        if (this.uploadedFilePath) {
            this.premadeGuideService.deletePdf({ path: this.uploadedFilePath }).subscribe({
                next: () => {
                    console.log('Uploaded file cleaned up on cancel');
                },
                error: error => {
                    console.error('Error cleaning up file on cancel:', error);
                },
            });
        }

        this.modal.destroy({ success: false });
    }

    getGuideTypeName(): string {
        switch (this.guideType) {
            case GuideTypes.SchoolEmergencyReferenceGuide:
                return 'School Emergency Reference Guide';
            case GuideTypes.EmergencyMapAndProceduresPoster:
                return 'Emergency Map and Procedures Poster';
            case GuideTypes.ParentEmergencyProceduresBrochure:
                return 'Parent Emergency Procedures Brochure';
            default:
                return 'Guide';
        }
    }

    getItemLabel(): string {
        switch (this.guideType) {
            case GuideTypes.EmergencyMapAndProceduresPoster:
                return 'poster';
            case GuideTypes.ParentEmergencyProceduresBrochure:
                return 'brochure';
            default:
                return 'guide';
        }
    }

    getItemLabelCapitalized(): string {
        const label = this.getItemLabel();
        return label.charAt(0).toUpperCase() + label.slice(1);
    }
}
