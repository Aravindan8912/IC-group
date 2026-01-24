import { Component, Input, Output, EventEmitter } from '@angular/core';
import { MediaService } from '../media.service';

@Component({
    selector: 'app-media-viewer-modal',
    templateUrl: './media-viewer-modal.component.html',
})
export class MediaViewerModalComponent {
    @Input() visible = false;
    @Input() mediaUrl = '';
    @Input() signedUrl = '';
    @Output() visibleChange = new EventEmitter<boolean>();

    constructor(public mediaService: MediaService) {}

    get isVideo(): boolean {
        return this.mediaService.isVideoFile(this.mediaUrl);
    }

    get modalTitle(): string {
        return this.isVideo ? 'Video' : 'Photo';
    }

    close(): void {
        this.visible = false;
        this.visibleChange.emit(false);
    }
}
