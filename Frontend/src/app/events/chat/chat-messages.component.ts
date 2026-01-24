import { Component, Input, ChangeDetectorRef, OnChanges, SimpleChanges } from '@angular/core';
import { Store } from '@ngxs/store';
import { ChatState } from './chat.state';
import { ChatMessage } from '../../models/chat';
import { MediaService } from '../shared/media.service';

interface HierarchicalMessage extends ChatMessage {
    replies: HierarchicalMessage[];
    isExpanded: boolean;
}

@Component({
    selector: 'app-chat-messages',
    templateUrl: './chat-messages.component.html',
    styleUrls: ['./chat-messages.component.less'],
})
export class ChatMessagesComponent implements OnChanges {
    @Input() pinId: string | null = null;
    @Input() pinIds: string[] | null = null; // For multiple pins (when pin type is selected)
    @Input() pinPhotoUrls: Map<string, string[]> = new Map(); // Map of pinId to photoUrls
    @Input() eventId!: number;
    @Input() title = 'Chat Messages';
    @Input() noMessagesText = 'No messages';
    @Input() noSelectionText = 'No selection made';
    @Input() showHeader = true;

    imageViewerVisible = false;
    currentViewImage = '';
    currentViewMediaUrl = ''; // Store the original URL to check file type

    private cachedHierarchicalMessages: HierarchicalMessage[] = [];

    constructor(
        private store: Store,
        private cdr: ChangeDetectorRef,
        public mediaService: MediaService
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['pinId'] || changes['pinIds'] || changes['pinPhotoUrls']) {
            this.buildHierarchicalMessages();
        }
    }

    private buildHierarchicalMessages(): void {
        // Normalize to always work with array of pinIds
        const pinIdsToProcess = this.pinId ? [this.pinId] : this.pinIds || [];
        if (pinIdsToProcess.length === 0) {
            this.cachedHierarchicalMessages = [];
            return;
        }

        const getThreadIdForPin = this.store.selectSnapshot(ChatState.getThreadIdForPin);
        const messageHierarchy = this.store.selectSnapshot(ChatState.getMessageHierarchy);
        const processedThreadIds = new Set<number>();
        const rootMessages: HierarchicalMessage[] = [];

        // Process each pin and build hierarchy directly
        pinIdsToProcess.forEach(pinId => {
            const threadId = getThreadIdForPin(pinId);
            if (!threadId || processedThreadIds.has(threadId)) return;

            processedThreadIds.add(threadId);

            // Get parent message
            const parentMessage = (messageHierarchy[0] || []).find(msg => msg.id === threadId);
            if (!parentMessage) return;

            // Clone and enhance parent message with pin photos
            const pinPhotos = this.pinPhotoUrls.get(pinId) || [];
            const parentWithState: HierarchicalMessage = {
                ...parentMessage,
                photoUrls: [...(parentMessage.photoUrls || []), ...pinPhotos],
                replies: [],
                isExpanded: true,
            };

            // Get thread messages and add as replies
            const threadMessages = messageHierarchy[threadId] || [];
            threadMessages.forEach(replyMsg => {
                parentWithState.replies.push({
                    ...replyMsg,
                    replies: [],
                    isExpanded: true,
                });
            });

            rootMessages.push(parentWithState);
        });

        // Sort root messages by timestamp if multiple pins
        if (pinIdsToProcess.length > 1) {
            rootMessages.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
            // Sort replies as well
            rootMessages.forEach(msg => {
                msg.replies.sort((a, b) => new Date(a.sentAt).getTime() - new Date(b.sentAt).getTime());
            });
        }

        this.cachedHierarchicalMessages = rootMessages;
    }

    getHierarchicalMessages(): HierarchicalMessage[] {
        return this.cachedHierarchicalMessages;
    }

    getMessageCount(): number {
        if (this.cachedHierarchicalMessages.length === 0) return 0;

        // Count parent messages + all replies
        return this.cachedHierarchicalMessages.reduce((total, parent) => {
            return total + 1 + (parent.replies?.length || 0);
        }, 0);
    }

    trackByMessageId(index: number, item: ChatMessage): number {
        return item.id;
    }

    getParticipantName(participant: any): string {
        return participant?.user?.name || participant?.guestName || 'Unknown User';
    }

    convertToDate(sentAt: string | Date): Date {
        return sentAt instanceof Date ? sentAt : new Date(sentAt);
    }

    toggleMessageExpansion(message: HierarchicalMessage): void {
        message.isExpanded = !message.isExpanded;
    }

    formatMessageContent(messageContent: string): string {
        // ISO 8601 date regex pattern
        const isoDateRegex = /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z\b/g;

        return messageContent.replace(isoDateRegex, isoString => {
            try {
                const date = new Date(isoString);

                if (isNaN(date.getTime())) {
                    return isoString;
                }

                const options: Intl.DateTimeFormatOptions = {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                    hour12: true,
                };
                const formattedDate = new Intl.DateTimeFormat('en-US', options).format(date);
                return formattedDate;
            } catch (error) {
                return isoString;
            }
        });
    }

    hasPhotos(message: ChatMessage): boolean {
        return message.photoUrls !== null && message.photoUrls !== undefined && message.photoUrls.length > 0;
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
}
