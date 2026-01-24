import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { PIN_TYPES, PinType, PinTypeConfig } from '../../models/types/pin.type';
import { PinManager } from '../canvas/pin-manager';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { MediaService } from '../shared/media.service';
import { ChatApiService } from '../chat/chat-api.service';
import { Store } from '@ngxs/store';
import { ChatState } from '../chat/chat.state';

@Component({
    selector: 'app-pin-details',
    templateUrl: './pin-details.component.html',
    styleUrls: ['./pin-details.component.less'],
})
export class PinDetailsComponent implements OnInit {
    pinId = '';
    mapId = 0;
    comments = '';
    originalComments = '';
    type: PinType = PinType.GUNMAN;
    originalType: PinType = PinType.GUNMAN;
    pinColor = ''; // Add property for pin color
    pinManager?: PinManager;
    isEditing = true;
    allPinTypes: PinTypeConfig[] = PIN_TYPES;

    // Photo upload properties
    photoUrls: string[] = [];
    originalPhotoUrls: string[] = [];
    uploadingPhotos = false;
    eventId = 0;

    // Image viewer properties
    imageViewerVisible = false;
    currentViewImage = '';
    currentViewMediaUrl = ''; // Store the original URL to check file type

    // Tab tracking
    currentTabIndex = 0;

    threadId: number | undefined = undefined;
    chatApi?: ChatApiService;

    constructor(
        private modal: NzModalRef,
        private message: NzNotificationService,
        private cdr: ChangeDetectorRef,
        private store: Store,
        public mediaService: MediaService
    ) {
        const getThreadIdForPin = this.store.selectSnapshot(ChatState.getThreadIdForPin);

        // Get data from modal
        const data = this.modal.getConfig().nzData;
        if (data) {
            this.pinId = data.pinId || '';
            this.mapId = data.mapId || 0;
            this.comments = data.comments || '';
            this.originalComments = data.comments || '';
            this.photoUrls = data.photoUrls || [];
            this.originalPhotoUrls = [...(data.photoUrls || [])];
            this.eventId = data.eventId || 0;

            // Convert data.type to PinType enum - it might be a label string
            const pinConfig = PIN_TYPES.find(p => p.label === data.type || p.type === data.type);
            this.type = pinConfig ? pinConfig.type : PinType.GUNMAN;
            this.originalType = pinConfig ? pinConfig.type : PinType.GUNMAN;

            this.pinManager = data.pinManager;
            this.chatApi = data.chatApiService;

            this.threadId = getThreadIdForPin(this.pinId) || undefined;
        }
    }

    ngOnInit(): void {
        // Find the color for this pin type
        const pinConfig = PIN_TYPES.find(p => p.type === this.type);
        if (pinConfig) {
            this.pinColor = pinConfig.color;
        } else {
            this.pinColor = '#cccccc'; // Default gray color if not found
        }
    }

    /**
     * Close the dialog and auto-save if there are unsaved changes
     */
    close(): void {
        // Auto-save any unsaved changes before closing
        if (this.isEditing && this.hasChanges) {
            this.savePin();
        }
        this.modal.destroy();
    }

    /**
     * Start editing comments
     */
    startEditing(): void {
        this.isEditing = true;
    }

    /**
     * Cancel editing and revert changes
     * This allows users to discard changes if they want to
     */
    cancelEditing(): void {
        this.comments = this.originalComments;
        this.type = this.originalType;
        this.photoUrls = [...this.originalPhotoUrls];
        this.isEditing = false;
    }

    /**
     * Select a pin type
     */
    selectPinType(pinType: PinType): void {
        this.type = pinType;
        // Update pin color when type changes
        const pinConfig = this.getCurrentPinConfig();
        this.pinColor = pinConfig.color;
    }

    /**
     * Get current pin configuration
     */
    getCurrentPinConfig(): PinTypeConfig {
        return PIN_TYPES.find(p => p.type === this.type) || PIN_TYPES[0];
    }

    /**
     * Save the updated comments
     */
    savePin(): void {
        if (this.pinManager && this.mapId && this.pinId) {
            // Update the pin in the pin manager
            this.pinManager.updatePin(this.mapId, this.pinId, this.type, this.photoUrls, this.comments);

            // Get the updated pin data for the socket event
            const updatedPin = this.pinManager.getPin(this.mapId, this.pinId);
            if (updatedPin) {
                // Emit a custom event to notify that a pin was updated
                const customEvent = new CustomEvent('pin-updated', {
                    detail: {
                        pinId: this.pinId,
                        mapId: this.mapId,
                        pin: updatedPin,
                    },
                });
                document.dispatchEvent(customEvent);
            }

            // Update original comments, type, and photos, then exit edit mode
            this.originalComments = this.comments;
            this.originalType = this.type;
            this.originalPhotoUrls = [...this.photoUrls];
            this.isEditing = false;
        }
    }

    /**
     * Check if comments, type or photos have been modified
     */
    get hasChanges(): boolean {
        const photoUrlsChanged = JSON.stringify(this.photoUrls) !== JSON.stringify(this.originalPhotoUrls);
        return this.comments !== this.originalComments || this.type !== this.originalType || photoUrlsChanged;
    }

    /**
     * Delete this pin
     */
    deletePin(): void {
        if (this.pinManager && this.mapId && this.pinId) {
            this.pinManager.deletePin(this.mapId, this.pinId);

            // Close the dialog
            this.modal.destroy();
        }
    }

    // Photo upload methods
    onPhotoSelect(files: FileList | null): void {
        if (!files || files.length === 0) return;

        const newFiles = Array.from(files).filter(file => {
            // Check file type - allow images and videos
            const isImage = file.type.startsWith('image/');
            const isVideo = file.type.startsWith('video/');
            if (!isImage && !isVideo) {
                this.message.error(`${file.name} is not a valid image or video file`, '', { nzKey: 'key' });
                return false;
            }

            // Check file size (10MB for images, 50MB for videos)
            const maxSize = isVideo ? 50 : 10;
            const isWithinLimit = file.size / 1024 / 1024 < maxSize;
            if (!isWithinLimit) {
                this.message.error(`${file.name} is too large. Maximum size is ${maxSize}MB`, '', { nzKey: 'key' });
                return false;
            }

            return true;
        });

        if (newFiles.length === 0) return;

        // Check total photo limit
        if (this.photoUrls.length + newFiles.length > 5) {
            this.message.error('Maximum 5 media files per pin', '', { nzKey: 'key' });
            return;
        }

        // Upload photos
        this.uploadPhotos(newFiles);
    }

    private async uploadPhotos(files: File[]): Promise<void> {
        this.uploadingPhotos = true;

        try {
            // Upload files using media service
            const uploadedKeys = await this.mediaService.uploadMediaFiles(files, this.eventId);

            // Add uploaded keys to photoUrls
            this.photoUrls.push(...uploadedKeys);

            this.message.success(`${files.length} file(s) uploaded successfully`, '', { nzKey: 'key' });
        } catch (error) {
            console.error('Error uploading files:', error);
            this.message.error('Failed to upload files. Please try again.', '', { nzKey: 'key' });
        } finally {
            this.uploadingPhotos = false;
        }
    }

    async removePhoto(photoUrl: string): Promise<void> {
        try {
            // Delete using media service
            await this.mediaService.deleteMediaFile(photoUrl, this.eventId);

            // Remove from local state
            this.photoUrls = this.photoUrls.filter(url => url !== photoUrl);

            this.message.success('Media deleted successfully', '', { nzKey: 'key' });
        } catch (error) {
            console.error('Error deleting media:', error);
            this.message.error('Failed to delete media. Please try again.', '', { nzKey: 'key' });
        }
    }

    onDragOver(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();
    }

    onDragLeave(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();
    }

    onDrop(event: DragEvent): void {
        event.preventDefault();
        event.stopPropagation();

        const files = event.dataTransfer?.files;
        if (files && files.length > 0) {
            this.onPhotoSelect(files);
        }
    }

    getSignedUrl(photoUrl: string): string {
        return this.mediaService.getSignedUrl(photoUrl, this.eventId, this.cdr);
    }

    async viewImage(imageUrl: string): Promise<void> {
        this.currentViewMediaUrl = imageUrl;
        const result = await this.mediaService.prepareMediaForViewing(imageUrl, this.eventId);

        if (result.shouldShow) {
            this.currentViewImage = result.signedUrl;
            this.imageViewerVisible = true;
        }
    }

    closeImageViewer(): void {
        this.imageViewerVisible = false;
        this.currentViewImage = '';
        this.currentViewMediaUrl = '';
    }

    isVideoFile(url: string): boolean {
        return this.mediaService.isVideoFile(url);
    }

    /**
     * Handle tab change
     */
    onTabChange(index: number): void {
        this.currentTabIndex = index;

        // If switching to chat tab (index 1), refresh threadId
        if (index === 1) {
            const getThreadIdForPin = this.store.selectSnapshot(ChatState.getThreadIdForPin);
            this.threadId = getThreadIdForPin(this.pinId) || undefined;
        }
    }

    /**
     * Get photo URLs as a map for the chat messages component
     */
    getPinPhotoUrlsMap(): Map<string, string[]> {
        const map = new Map<string, string[]>();
        map.set(this.pinId, this.photoUrls || []);
        return map;
    }

    /**
     * Handle message sent from chat input component
     */
    onPinChatMessageSent(event: { message: string; photos: string[] }): void {
        if (this.chatApi) {
            this.chatApi.sendMessage(event.message, this.threadId, event.photos.length > 0 ? event.photos : undefined);
        }
    }
}
