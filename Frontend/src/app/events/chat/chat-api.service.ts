import { Injectable } from '@angular/core';
import { Store } from '@ngxs/store';
import { filter, take } from 'rxjs';
import { ChatMessage } from '../../models/chat';
import { EmergencyEventSocketService, SocketMessage } from '../emergency-event-socket.service';
import { CRDTHelper } from '../../utilities/crdt.helper';
import {
    AddMessageAction,
    SetMessagesAction,
    SetCurrentEventAction,
    SetThreadModeAction,
    DeleteMessageAction,
    MarkMessagesAsReadAction,
    ChatState,
} from './chat.state';

@Injectable()
export class ChatApiService {
    constructor(
        private socketService: EmergencyEventSocketService,
        private store: Store
    ) {
        this.setupSocketListeners();
    }

    private setupSocketListeners(): void {
        // Listen for new chat messages
        this.socketService.getMessagesByType('chat-message-sent').subscribe((socketMessage: SocketMessage) => {
            const chatMessage = socketMessage.data as ChatMessage;
            this.store.dispatch(new AddMessageAction(chatMessage));
        });

        // Listen for chat message deleted
        this.socketService.getMessagesByType('chat-message-deleted').subscribe((socketMessage: SocketMessage) => {
            const { messageId } = socketMessage.data as { messageId: number };
            this.store.dispatch(new DeleteMessageAction(messageId));
        });

        // Listen for chat message history
        this.socketService.getMessagesByType('chat-messages-history').subscribe((socketMessage: SocketMessage) => {
            const { messages } = socketMessage.data as {
                messages: ChatMessage[];
                limit: number;
                offset: number;
                hasMore: boolean;
            };

            this.store.dispatch(new SetMessagesAction(messages));
        });
    }

    // Set current event ID and current participant ID, clear messages
    setCurrentEvent(eventId: number, participantId: number): void {
        this.store.dispatch(new SetCurrentEventAction(eventId, participantId));
    }

    /*
     * Send a new message (parentId is optional for threading, photoUrls is optional for attachments)
     * params:
     *         message - message text
     *         parentId - optional parent message ID for threading
     *         photoUrls - optional array of photo URLs for attachments
     */
    sendMessage(message: string, parentId?: number, photoUrls?: string[]): void {
        if (!message.trim() && (!photoUrls || photoUrls.length === 0)) return;

        // Wait for connection before sending
        this.socketService.connectionState$
            .pipe(
                filter(state => state.status === 'connected'),
                take(1)
            )
            .subscribe(() => {
                const crdtMetadata = CRDTHelper.generateMessageCRDT();
                this.socketService.sendChatMessage(message, crdtMetadata.lamportTimestamp, parentId, photoUrls);
            });
    }

    // Delete a message (and all child messages if it's a parent message)
    deleteMessage(messageId: number): void {
        // Wait for connection before sending
        this.socketService.connectionState$
            .pipe(
                filter(state => state.status === 'connected'),
                take(1)
            )
            .subscribe(() => {
                this.socketService.deleteChatMessage(messageId);
            });
    }

    // Load messages for current event (always gets all messages, filtering happens in state)
    loadMessages(eventId: number): Promise<void> {
        return new Promise((resolve, reject) => {
            this.socketService.connectionState$
                .pipe(
                    filter(state => state.status === 'connected'),
                    take(1)
                )
                .subscribe(() => {
                    try {
                        this.socketService.getChatMessages(999999, 0); // Load ALL messages with a very large limit
                        resolve();
                    } catch (error) {
                        reject(error);
                    }
                });
        });
    }

    // Enter thread mode for a specific parent message
    enterThreadMode(parentId: number): void {
        this.store.dispatch(new SetThreadModeAction(parentId));
    }

    // Exit thread mode
    exitThreadMode(): void {
        this.store.dispatch(new SetThreadModeAction(null));
    }

    // Handle reference filtering (finds parent and enters thread mode)
    filterByReference(referenceId: string): void {
        // Find parent message with this reference and enter thread mode
        const messageHierarchy = this.store.selectSnapshot(ChatState.getMessageHierarchy);
        const rootMessages = messageHierarchy[0] || [];
        const parentMessage = rootMessages.find((m: any) => m.referenceId === referenceId);
        if (parentMessage) {
            this.enterThreadMode(parentMessage.id);
        } else {
            this.exitThreadMode();
        }
    }

    deleteByReference(referenceId: string): void {
        const messageHierarchy = this.store.selectSnapshot(ChatState.getMessageHierarchy);
        const rootMessages = messageHierarchy[0] || [];
        const parentMessage = rootMessages.find((m: any) => m.referenceId === referenceId);
        if (parentMessage) {
            this.deleteMessage(parentMessage.id);
        }
    }

    // Mark messages as read (specific IDs or all if not provided)
    markMessagesAsRead(messageIds?: number[]): void {
        this.store.dispatch(new MarkMessagesAsReadAction(messageIds));
    }
}
