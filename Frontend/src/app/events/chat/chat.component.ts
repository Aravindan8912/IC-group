import {
    Component,
    OnInit,
    OnDestroy,
    OnChanges,
    AfterViewChecked,
    SimpleChanges,
    Input,
    ChangeDetectorRef,
    HostBinding,
} from '@angular/core';
import { Subject, takeUntil } from 'rxjs';
import { Store } from '@ngxs/store';
import { ChatApiService } from './chat-api.service';
import { ChatMessage, ChatParticipant } from '../../models/chat';
import { ChatState } from './chat.state';

// Custom chat tree node interface
interface ChatTreeNode {
    id: number;
    parentId?: number;
    hasTitle: boolean;
    title: string;
    key: string;
    isLeaf: boolean;
    isExpanded?: boolean;
    messageData: ChatMessage;
    replyCount: number;
    participantName: string;
    sentAt: Date;
    hasPhotos: boolean;
    photoUrls: string[];
    children?: ChatTreeNode[];
}
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { PinManager } from '../canvas/pin-manager';
import { MediaService } from '../shared/media.service';

@Component({
    selector: 'app-chat',
    templateUrl: './chat.component.html',
    styleUrls: ['./chat.component.less'],
})
export class ChatComponent implements OnInit, OnDestroy, OnChanges, AfterViewChecked {
    @HostBinding('class') hostClass = 'h-full block';
    @Input() eventId!: number;
    @Input() participantId!: number;
    @Input() isEventInitiator!: boolean;
    @Input() pinManager!: PinManager;

    // Data from NGXS store
    currentParentId: number | null = null;

    // View mode state
    viewMode: 'tree' | 'thread' = 'tree';
    expandedKeys: string[] = [];
    private expandedKeysInitialized = false;
    private savedTreeExpandedKeys: string[] = [];

    // Local UI state
    imageViewerVisible = false;
    currentViewImage = '';
    currentViewMediaUrl = ''; // Store the original URL to check file type

    private readonly destroy$ = new Subject<void>();
    private intersectionObserver?: IntersectionObserver;
    private observedMessageElements = new Map<number, Element>();
    private previousMessageCount = 0;

    constructor(
        private store: Store,
        private chatApi: ChatApiService,
        private cdr: ChangeDetectorRef,
        private message: NzNotificationService,
        public mediaService: MediaService
    ) {}

    ngOnInit(): void {
        this.setupChatSubscriptions();
        this.loadInitialMessages();
    }

    ngOnChanges(changes: SimpleChanges): void {
        // Set up pin change subscription when pinManager becomes available
        if (changes['pinManager'] && changes['pinManager'].currentValue && !changes['pinManager'].previousValue) {
            this.setupPinSubscription();
        }
    }

    ngAfterViewChecked(): void {
        // Check if there are new messages in the DOM
        const messageElements = document.querySelectorAll('[data-message-id]');
        if (messageElements.length !== this.previousMessageCount) {
            this.previousMessageCount = messageElements.length;
            // New messages detected, refresh observer
            this.observeMessageElements();
        }
    }

    ngOnDestroy(): void {
        // Disconnect intersection observer
        if (this.intersectionObserver) {
            this.intersectionObserver.disconnect();
        }

        this.destroy$.next();
        this.destroy$.complete();
    }

    private setupChatSubscriptions(): void {
        // Subscribe to current parent ID for thread mode
        this.store
            .select(ChatState.getCurrentParentId)
            .pipe(takeUntil(this.destroy$))
            .subscribe(parentId => {
                this.currentParentId = parentId;
                this.viewMode = parentId ? 'thread' : 'tree';
                this.cdr.detectChanges();
            });
    }

    private setupPinSubscription(): void {
        // Subscribe to pin changes to refresh photo URLs when pins are updated
        if (this.pinManager && this.pinManager.pinsChanged) {
            this.pinManager.pinsChanged.pipe(takeUntil(this.destroy$)).subscribe(() => {
                // Trigger change detection to refresh photo URLs from updated pins
                this.cdr.detectChanges();
            });
        }
    }

    private loadInitialMessages(): void {
        // Set current event and load messages through API (pass participantId to exclude own messages from unread)
        this.chatApi.setCurrentEvent(this.eventId, this.participantId);
        this.chatApi.loadMessages(this.eventId).then(() => {
            // Don't mark all messages as read on initial load
            // Only mark visible messages as read when they appear in viewport
            this.setupIntersectionObserver();
        });
    }

    handleTreeNodeClick(node: ChatTreeNode, clickHandler: string): void {
        if (clickHandler === 'tree') {
            // For tree mode, enter thread view when clicking on any node
            const messageData = node.messageData;
            if (messageData) {
                const parentId = messageData.parentId || messageData.id;
                this.enterThreadView(parentId);
            }
        }
        // In thread mode, clicking doesn't change views, just allows interaction
    }

    toggleNodeExpansion(node: ChatTreeNode): void {
        if (node && node.children && node.children.length > 0) {
            const nodeKey = node.key;
            const keyIndex = this.expandedKeys.indexOf(nodeKey);

            if (keyIndex !== -1) {
                // Remove from expanded keys to collapse
                this.expandedKeys.splice(keyIndex, 1);
            } else {
                // Add to expanded keys to expand
                this.expandedKeys.push(nodeKey);
            }
        }
    }

    getHierarchyTreeNodes(): ChatTreeNode[] {
        const messageHierarchy = this.store.selectSnapshot(ChatState.getMessageHierarchy);
        const nodes: ChatTreeNode[] = [];

        // Get root messages (messages without parentId)
        const rootMessages = messageHierarchy[0] || [];

        // Initialize expandedKeys for all root messages if not already initialized (default expanded state)
        if (!this.expandedKeysInitialized && rootMessages.length > 0) {
            this.expandedKeys = rootMessages.filter(msg => (messageHierarchy[msg.id] || []).length > 0).map(msg => `message-${msg.id}`);
            this.expandedKeysInitialized = true;
        }

        rootMessages.forEach(message => {
            const replies = messageHierarchy[message.id] || [];
            const hasReplies = replies.length > 0;

            const messageKey = `message-${message.id}`;
            const isExpanded = this.expandedKeys.includes(messageKey);

            // Get photo URLs from message and concatenate with pin photos if referenceId exists
            let allPhotoUrls = message.photoUrls || [];
            if (message.referenceId && this.pinManager) {
                // Try to find the pin in any map tab - we don't know which map the pin is on
                const mapTabs = (this.pinManager as PinManager).mapTabs || [];
                for (const mapTab of mapTabs) {
                    const pin = this.pinManager.getPin(mapTab.mapId, message.referenceId);
                    if (pin && pin.photoUrls && pin.photoUrls.length > 0) {
                        allPhotoUrls = [...allPhotoUrls, ...pin.photoUrls];
                        break; // Found the pin, no need to check other maps
                    }
                }
            }

            const node: ChatTreeNode = {
                hasTitle: message.message.length > 0,
                title: message.message.substring(0, 150) + (message.message.length > 150 ? '...' : ''),
                key: messageKey,
                id: message.id,
                parentId: message.parentId,
                isLeaf: !hasReplies,
                isExpanded: isExpanded,
                messageData: message,
                replyCount: replies.length,
                participantName: this.getParticipantName(message.participant),
                sentAt: this.convertToDate(message.sentAt),
                hasPhotos: allPhotoUrls.length > 0,
                photoUrls: allPhotoUrls,
            };

            // Add reply child nodes
            if (hasReplies) {
                const children: ChatTreeNode[] = replies.map(reply => ({
                    hasTitle: reply.message.length > 0,
                    title: reply.message.substring(0, 150) + (reply.message.length > 150 ? '...' : ''),
                    key: `message-${reply.id}`,
                    id: reply.id,
                    parentId: reply.parentId,
                    isLeaf: true,
                    messageData: reply,
                    replyCount: 0,
                    participantName: this.getParticipantName(reply.participant),
                    sentAt: this.convertToDate(reply.sentAt),
                    hasPhotos: this.hasPhotos(reply),
                    photoUrls: reply.photoUrls || [],
                }));
                node.children = children;
                // Set expansion state based on expandedKeys array
                node.isExpanded = this.expandedKeys.includes(`message-${message.id}`);
            }

            nodes.push(node);
        });

        return nodes;
    }

    getTreeNodeCount(): number {
        const messageHierarchy = this.store.selectSnapshot(ChatState.getMessageHierarchy);
        return (messageHierarchy[0] || []).length;
    }

    enterThreadView(parentId: number): void {
        // Save current tree expanded state before switching
        this.savedTreeExpandedKeys = [...this.expandedKeys];

        this.chatApi.enterThreadMode(parentId);
        this.expandedKeys = [];
        this.expandedKeysInitialized = false;

        // Dispatch event to notify pin-manager to select the pin visually
        // Find the message to get its referenceId (pinId)
        const messageHierarchy = this.store.selectSnapshot(ChatState.getMessageHierarchy);
        const rootMessages = messageHierarchy[0] || [];
        const parentMessage = rootMessages.find(m => m.id === parentId);
        if (parentMessage && parentMessage.referenceId) {
            const customEvent = new CustomEvent('thread-entered', {
                detail: {
                    referenceId: parentMessage.referenceId,
                },
            });
            document.dispatchEvent(customEvent);
        }

        // Refresh observer to track messages in thread view
        this.refreshMessageObserver();
    }

    exitThreadView(): void {
        this.chatApi.exitThreadMode();

        // Restore saved tree expanded state
        this.expandedKeys = [...this.savedTreeExpandedKeys];
        this.expandedKeysInitialized = true; // Mark as initialized to prevent re-initialization

        // Dispatch event to notify pin-manager to deselect all pins visually
        const customEvent = new CustomEvent('thread-exited', {
            detail: {},
        });
        document.dispatchEvent(customEvent);

        // Refresh observer to track messages in tree view
        this.refreshMessageObserver();
    }

    /**
     * Handle message sent from chat input component
     */
    onChatMessageSent(event: { message: string; photos: string[] }): void {
        // Determine parent ID based on current view mode
        const parentId = this.viewMode === 'thread' && this.currentParentId ? this.currentParentId : undefined;

        // Send message through API
        this.chatApi.sendMessage(event.message || '', parentId, event.photos.length > 0 ? event.photos : undefined);
    }

    convertToDate(sentAt: string | Date): Date {
        return sentAt instanceof Date ? sentAt : new Date(sentAt);
    }

    formatMessageContent(messageContent: string): string {
        // ISO 8601 date regex pattern
        const isoDateRegex = /\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z\b/g;

        return messageContent.replace(isoDateRegex, isoString => {
            try {
                const date = new Date(isoString);

                // Format using MM/DD/YYYY, hh:mm AM/PM
                if (isNaN(date.getTime())) {
                    // If date is invalid, return original string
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
                // If conversion fails, return original string
                return isoString;
            }
        });
    }

    getParticipantName(participant: ChatParticipant): string {
        return participant.user?.name || participant.guestName || 'Unknown User';
    }

    getThreadMessages(): ChatMessage[] {
        const messageHierarchy = this.store.selectSnapshot(ChatState.getMessageHierarchy);
        if (!this.currentParentId) {
            return [];
        }

        // Get parent message and its replies
        const rootMessages = messageHierarchy[0] || [];
        const parentMessage = rootMessages.find(m => m.id === this.currentParentId);
        const replies = messageHierarchy[this.currentParentId] || [];

        return parentMessage ? [parentMessage, ...replies] : replies;
    }

    getThreadTreeNodes(): ChatTreeNode[] {
        const threadMessages = this.getThreadMessages();
        if (!threadMessages || threadMessages.length === 0) {
            return [];
        }

        const nodes: ChatTreeNode[] = [];
        const messageMap = new Map<number, ChatMessage>();
        const childrenMap = new Map<number, ChatMessage[]>();

        // First pass: organize messages and build parent-child relationships
        threadMessages.forEach(message => {
            messageMap.set(message.id, message);
            if (message.parentId) {
                if (!childrenMap.has(message.parentId)) {
                    childrenMap.set(message.parentId, []);
                }
                childrenMap.get(message.parentId)!.push(message);
            }
        });

        // Find root messages (messages without parentId or with parentId that doesn't exist in current thread)
        const rootMessages = threadMessages.filter(message => {
            if (!message.parentId) return true;
            // Only include root messages that don't have parent in current thread
            return !messageMap.has(message.parentId);
        });

        // Build tree nodes
        rootMessages.forEach(message => {
            const hasReplies = childrenMap.has(message.id);
            const children = childrenMap.get(message.id) || [];

            // Get photo URLs from message and concatenate with pin photos if referenceId exists
            let allPhotoUrls = message.photoUrls || [];
            if (message.referenceId && this.pinManager) {
                // Try to find the pin in any map tab - we don't know which map the pin is on
                const mapTabs = (this.pinManager as PinManager).mapTabs || [];
                for (const mapTab of mapTabs) {
                    const pin = this.pinManager.getPin(mapTab.mapId, message.referenceId);
                    if (pin && pin.photoUrls && pin.photoUrls.length > 0) {
                        allPhotoUrls = [...allPhotoUrls, ...pin.photoUrls];
                        break; // Found the pin, no need to check other maps
                    }
                }
            }

            const node: ChatTreeNode = {
                hasTitle: message.message.length > 0,
                title: message.message,
                key: `thread-${message.id}`,
                id: message.id,
                parentId: message.parentId,
                isLeaf: !hasReplies,
                isExpanded: true, // Always expand in thread view
                messageData: message,
                replyCount: children.length,
                participantName: this.getParticipantName(message.participant),
                sentAt: this.convertToDate(message.sentAt),
                hasPhotos: allPhotoUrls.length > 0,
                photoUrls: allPhotoUrls,
            };

            // Add reply child nodes if any
            if (hasReplies) {
                const childNodes: ChatTreeNode[] = children.map(reply => ({
                    hasTitle: reply.message.length > 0,
                    title: reply.message,
                    key: `thread-${reply.id}`,
                    id: reply.id,
                    parentId: reply.parentId,
                    isLeaf: true,
                    messageData: reply,
                    replyCount: 0,
                    participantName: this.getParticipantName(reply.participant),
                    sentAt: this.convertToDate(reply.sentAt),
                    hasPhotos: this.hasPhotos(reply),
                    photoUrls: reply.photoUrls || [],
                }));
                node.children = childNodes;
            }

            nodes.push(node);
        });

        return nodes;
    }

    trackByNodeId(index: number, node: ChatTreeNode): string {
        return node.key;
    }

    trackByPhotoUrl(index: number, photoUrl: string): string {
        return photoUrl;
    }

    filterMessagesByReference(referenceId: string): void {
        this.chatApi.filterByReference(referenceId);
    }

    deleteMessagesByReference(referenceId: string) {
        this.chatApi.deleteByReference(referenceId);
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

    // Message deletion methods
    canDeleteMessage(): boolean {
        // Only allow event initiators to delete messages
        return this.isEventInitiator === true;
    }

    performDelete(messageId: number): void {
        try {
            // Call the delete API through chat service
            this.chatApi.deleteMessage(messageId);

            // Show success message
            this.message.success('Message deleted successfully', '', { nzKey: 'key' });
        } catch (error) {
            console.error('Error deleting message:', error);
            this.message.error('Failed to delete message. Please try again.', '', { nzKey: 'key' });
        }
    }

    markMessagesAsRead(messageIds?: number[]): void {
        this.chatApi.markMessagesAsRead(messageIds);
    }

    /**
     * Setup Intersection Observer to track when messages become visible
     * and mark them as read automatically
     */
    private setupIntersectionObserver(): void {
        // Clean up existing observer if any
        if (this.intersectionObserver) {
            this.intersectionObserver.disconnect();
        }

        // Create new observer with threshold of 50% visibility
        this.intersectionObserver = new IntersectionObserver(
            entries => {
                const visibleMessageIds: number[] = [];

                entries.forEach(entry => {
                    if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
                        // Message is at least 50% visible
                        const messageId = Number(entry.target.getAttribute('data-message-id'));
                        if (messageId) {
                            visibleMessageIds.push(messageId);
                        }
                    }
                });

                // Mark visible messages as read
                if (visibleMessageIds.length > 0) {
                    this.markMessagesAsRead(visibleMessageIds);
                }
            },
            {
                root: null, // viewport
                threshold: 0.5, // 50% visibility required
            }
        );

        // Observe all message elements after a short delay to ensure DOM is ready
        setTimeout(() => {
            this.observeMessageElements();
        }, 100);
    }

    /**
     * Find and observe all message elements in the DOM
     */
    private observeMessageElements(): void {
        if (!this.intersectionObserver) return;

        // Find all message elements (both in tree and thread views)
        const messageElements = document.querySelectorAll('[data-message-id]');

        messageElements.forEach(element => {
            const messageId = Number(element.getAttribute('data-message-id'));
            if (messageId && !this.observedMessageElements.has(messageId)) {
                this.intersectionObserver!.observe(element);
                this.observedMessageElements.set(messageId, element);
            }
        });
    }

    /**
     * Re-observe message elements when view changes (e.g., entering/exiting thread mode)
     * This should be called after the view updates
     */
    refreshMessageObserver(): void {
        // Clear the map of observed elements
        this.observedMessageElements.clear();

        // Re-observe all current message elements
        setTimeout(() => {
            this.observeMessageElements();
        }, 100);
    }
}
