import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NzUploadFile, NzUploadXHRArgs } from 'ng-zorro-antd/upload';
import { Subscription } from 'rxjs';
import { Assert } from 'src/app/utilities/assert';
import { FileHelper } from 'src/app/utilities/file.helper';
import { QueueUploadService } from '../services/upload.service';
import { takeUntil } from 'rxjs/operators';
import { Subject } from 'rxjs';
import { UploadQueueStatus, UploadStatusType } from 'src/app/models/types/upload.type';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { plainToClass } from 'class-transformer';
import { FileDto } from 'src/app/models/file';

@Component({
    selector: 'app-multi-file-upload',
    templateUrl: './multi-file-upload.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: MultiFileUploadComponent,
            multi: true,
        },
        QueueUploadService,
    ],
})
export class MultiFileUploadComponent implements OnInit, OnDestroy, ControlValueAccessor {
    @ViewChild('tplUploadFiles') tplUploadFiles!: TemplateRef<object>;

    @Input() uploadUrl!: string;
    @Input() fieldName = 'files';
    @Input() accept = 'image/png,image/jpeg,image/jpg,application/pdf';
    @Input() allowPreview = true;
    @Input() uploadText = 'Click or drag files to this area to upload';
    @Input() acceptText = 'Supports: PNG, JPEG, JPG, PDF';

    @Output() deleteFile = new EventEmitter<string>();
    @Output() downloadFile = new EventEmitter<string>();

    filePaths: string[] = [];
    fileList: NzUploadFile[] = [];
    uploadStatus: UploadStatusType = 'not-started';
    progressMap: { [key: string]: number } = {};
    queueStatus: UploadQueueStatus = { active: 0, queued: 0, total: 0, completed: 0 };

    private destroy$ = new Subject<void>();
    private uploadModalRef: NzModalRef | null = null;

    // ControlValueAccessor methods

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: string[]) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    constructor(
        private queueUploadService: QueueUploadService,
        private modalService: NzModalService
    ) {}

    ngOnInit(): void {
        // Subscribe to upload status
        this.queueUploadService
            .getUploadStatus()
            .pipe(takeUntil(this.destroy$))
            .subscribe(status => {
                this.uploadStatus = status;
                if (this.uploadModalRef) {
                    console.log(`nzOkDisabled: ${status !== 'completed'}`);
                    console.log(`nzCancelDisabled: ${status !== 'in-progress'}`);
                    this.uploadModalRef.updateConfig({
                        nzOkDisabled: this.isOkButtonDisabled(this.uploadStatus),
                        nzCancelDisabled: this.isCancelButtonDisabled(this.uploadStatus),
                    });
                }
                if (status === 'completed') {
                    this.handleUploadComplete();
                }
            });

        // Subscribe to progress updates
        this.queueUploadService
            .getUploadProgress()
            .pipe(takeUntil(this.destroy$))
            .subscribe(progress => {
                this.progressMap = progress;
            });

        // Update queue status periodically
        setInterval(() => {
            this.queueStatus = this.queueUploadService.getQueueStatus();
        }, 1000);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.queueUploadService.destroy();
    }

    // ControlValueAccessor implementation
    writeValue(value: string[]): void {
        this.filePaths = [];

        if (Assert.isNotNull(value) && value.length > 0) {
            this.filePaths = value;
        }
    }

    registerOnChange(fn: (value: string[]) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    // File actions
    onDeleteFile(path: string): void {
        // Emit delete event
        this.deleteFile.emit(path);
    }

    downloadFileClick(path: string): void {
        this.downloadFile.emit(path);
    }

    // Utility methods
    getFileIcon(path: string): string {
        return FileHelper.getNgZorroFileIconName(FileHelper.getExtensionFromUrl(path));
    }

    isImage(path: string): boolean {
        const ext = FileHelper.getExtensionFromUrl(path).toLowerCase();
        return ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext);
    }

    // File upload handling
    customUpload = (item: NzUploadXHRArgs): Subscription => {
        if (this.uploadStatus === 'not-started') {
            this.uploadStatus = 'in-progress';
        }
        return this.queueUploadService.queueUpload(item);
    };

    // Status helpers
    getAlertType(status: UploadStatusType): 'success' | 'info' | 'warning' | 'error' {
        switch (status) {
            case 'completed':
                return 'success';
            case 'in-progress':
                return 'info';
            case 'cancelling':
                return 'warning';
            case 'cancelled':
                return 'error';
            default:
                return 'info';
        }
    }

    getStatusMessage(status: UploadStatusType): string {
        switch (status) {
            case 'not-started':
                return 'Ready to upload';
            case 'in-progress':
                return 'Uploading files...';
            case 'cancelling':
                return 'Cancelling uploads...';
            case 'completed':
                return 'All uploads completed';
            case 'cancelled':
                return 'Uploads cancelled';
            default:
                return '';
        }
    }

    getStatusDescription(status: UploadQueueStatus): string {
        if (status.total === 0) return '';
        return `${status.completed} of ${status.total} files completed. ${status.active} uploading, ${status.queued} queued.`;
    }

    getStatusColor(progress: number | undefined): string {
        if (progress === undefined) return 'default';
        if (progress === 100) return 'success';
        if (progress === 0) return 'default';
        return 'processing';
    }

    getFileStatus(progress: number | undefined): string {
        if (progress === undefined) return 'Queued';
        if (progress === 100) return 'Completed';
        if (progress === 0) return 'Waiting';
        return 'Uploading';
    }

    getProgressStatus(percent: number): 'active' | 'success' | 'exception' {
        if (percent === 100) return 'success';
        if (percent < 0) return 'exception';
        return 'active';
    }

    private handleUploadComplete(): void {
        const uploadedResponses = this.queueUploadService.getUploadResponses();
        const plainUploadedFiles = uploadedResponses.reduce((acc, curr) => acc.concat(curr.response), []);
        const fileDtos = plainUploadedFiles.map(response => plainToClass(FileDto, response as object));

        // Update the file paths with the new uploads
        const uploadedPaths = fileDtos.map(file => file.key);

        this.filePaths = [...this.filePaths, ...uploadedPaths];
        this.onChange(this.filePaths);
    }

    private isOkButtonDisabled(status: UploadStatusType): boolean {
        return status !== 'completed';
    }

    private isCancelButtonDisabled(status: UploadStatusType): boolean {
        return !(status === 'not-started' || status === 'in-progress');
    }

    uploadFiles(): void {
        this.uploadStatus = 'not-started';
        this.fileList = [];
        this.progressMap = {};
        this.queueStatus = { active: 0, queued: 0, total: 0, completed: 0 };
        this.queueUploadService.initialize(this.uploadUrl, this.fieldName);

        if (this.uploadModalRef) {
            this.uploadModalRef.destroy();
        }

        this.uploadModalRef = this.modalService.create({
            nzContent: this.tplUploadFiles,
            nzWidth: '800px',
            nzOkDisabled: this.isOkButtonDisabled(this.uploadStatus),
            nzCancelDisabled: this.isCancelButtonDisabled(this.uploadStatus),
            nzOnOk: () => {
                return true;
            },
            nzOnCancel: async () => {
                // Only execute cancel if status is in-progress
                if (this.uploadStatus === 'in-progress') {
                    await this.queueUploadService.cancelAllUploads();
                }
                return true;
            },
        });
    }
}
