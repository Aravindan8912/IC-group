import { Component, Input, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';
import { NzUploadFile } from 'ng-zorro-antd/upload';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { MediaService } from '../media.service';

@Component({
    selector: 'app-chat-input',
    templateUrl: './chat-input.component.html',
})
export class ChatInputComponent {
    @Input() placeholder = 'Type a message...';
    @Input() showContextIndicator = false;
    @Input() contextText = '';
    @Input() contextIcon = '';
    @Input() contextClass = '';
    @Input() eventId!: number;

    @Output() messageSent = new EventEmitter<{ message: string; photos: string[] }>();

    @ViewChild('messageInput') messageInput?: ElementRef<HTMLTextAreaElement>;

    message = '';
    selectedPhotos: NzUploadFile[] = [];
    previewPhotos: string[] = [];
    photoModalVisible = false;
    uploadingPhotos = false;

    constructor(
        public mediaService: MediaService,
        private notification: NzNotificationService
    ) {}

    sendMessage(): void {
        const trimmedMessage = this.message.trim();
        if (!trimmedMessage && this.previewPhotos.length === 0) return;

        // Emit message with photos
        this.messageSent.emit({
            message: trimmedMessage || '',
            photos: this.previewPhotos.length > 0 ? this.previewPhotos : [],
        });

        // Clear inputs
        this.message = '';
        this.clearPhotoSelection();

        // Focus back to input
        if (this.messageInput) {
            this.messageInput.nativeElement.focus();
        }
    }

    onKeyPress(event: KeyboardEvent): void {
        if (event.key === 'Enter' && event.shiftKey) {
            // Allow Shift+Enter for new line (default behavior)
            return;
        }
        if (event.key === 'Enter') {
            // Enter alone sends the message
            event.preventDefault();
            this.sendMessage();
        }
    }

    openPhotoModal(): void {
        this.photoModalVisible = true;
    }

    cancelPhotoSelection(): void {
        this.photoModalVisible = false;
    }

    async onModalPhotoSelect(files: FileList | null): Promise<void> {
        if (!files || files.length === 0) return;

        const newFiles = Array.from(files).filter(file => {
            // Check file type - allow images and videos
            const isImage = file.type.startsWith('image/');
            const isVideo = file.type.startsWith('video/');
            if (!isImage && !isVideo) {
                this.notification.error('Error', `${file.name} is not a valid image or video file`);
                return false;
            }

            // Check file size (10MB for images, 50MB for videos)
            const maxSize = isVideo ? 50 : 10;
            const isWithinLimit = file.size / 1024 / 1024 < maxSize;
            if (!isWithinLimit) {
                this.notification.error('Error', `${file.name} is too large. Maximum size is ${maxSize}MB`);
                return false;
            }

            return true;
        });

        if (newFiles.length === 0) return;

        // Check if adding these files would exceed the limit
        if (this.selectedPhotos.length + newFiles.length > 5) {
            this.notification.error('Error', 'You can only upload a maximum of 5 files');
            return;
        }

        this.uploadingPhotos = true;

        try {
            // Upload files using media service
            const uploadedKeys = await this.mediaService.uploadMediaFiles(newFiles, this.eventId);

            // Create NzUploadFile objects for preview
            uploadedKeys.forEach((key, index) => {
                const nzFile: NzUploadFile = {
                    uid: Date.now().toString() + Math.random(),
                    name: newFiles[index].name,
                    status: 'done',
                    url: key,
                };
                this.selectedPhotos.push(nzFile);
                this.previewPhotos.push(key);
            });

            this.notification.success('Success', `${newFiles.length} file(s) uploaded successfully`);
            this.photoModalVisible = false;
        } catch (error) {
            console.error('Error uploading files:', error);
            this.notification.error('Error', 'Failed to upload files. Please try again.');
        } finally {
            this.uploadingPhotos = false;
        }
    }

    async removePhoto(photoUrl: string): Promise<void> {
        try {
            // Delete from S3
            await this.mediaService.deleteMediaFile(photoUrl, this.eventId);

            // Remove from selectedPhotos and previewPhotos
            this.selectedPhotos = this.selectedPhotos.filter(file => file.url !== photoUrl);
            this.previewPhotos = this.previewPhotos.filter(url => url !== photoUrl);

            this.notification.success('Success', 'File deleted successfully');
        } catch (error) {
            console.error('Error deleting file:', error);
            this.notification.error('Error', 'Failed to delete file. Please try again.');
        }
    }

    private clearPhotoSelection(): void {
        this.selectedPhotos = [];
        this.previewPhotos = [];
    }

    getSignedUrl(photoUrl: string): string {
        if (!this.eventId) return '';
        return this.mediaService.getSignedUrl(photoUrl, this.eventId);
    }
}
