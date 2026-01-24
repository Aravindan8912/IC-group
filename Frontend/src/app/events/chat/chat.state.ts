import { Injectable } from '@angular/core';
import { Action, State as NgxsState, StateContext, Selector } from '@ngxs/store';
import { ChatMessage } from '../../models/chat';
import { CRDTHelper } from '../../utilities/crdt.helper';

export interface ChatStateModel {
    currentEventId: number | null;
    messageHierarchy: { [parentId: number]: ChatMessage[] }; // Hierarchical storage
    unreadCount: number;

    // Thread state (parent ID indicates thread mode)
    currentParentId: number | null;

    // Pin to thread mapping (pinId -> threadId/messageId)
    pinThreadMapping: { [pinId: string]: number };

    // Chat history loaded timestamp - messages received after this are considered unread
    chatHistoryLoadedAt: number | null;

    // Current participant ID - to exclude own messages from unread count
    currentParticipantId: number | null;

    // Set of message IDs that have been seen/read by the user
    readMessageIds: Set<number>;
}

// Actions
export class SetCurrentEventAction {
    static readonly type = '[Chat] Set Current Event';
    constructor(
        public eventId: number,
        public participantId: number
    ) {}
}

export class SetMessagesAction {
    static readonly type = '[Chat] Set Messages';
    constructor(public messages: ChatMessage[]) {}
}

export class AddMessageAction {
    static readonly type = '[Chat] Add Message';
    constructor(public message: ChatMessage) {}
}

export class SetThreadModeAction {
    static readonly type = '[Chat] Set Thread Mode';
    constructor(public parentId: number | null) {}
}

export class MarkMessagesAsReadAction {
    static readonly type = '[Chat] Mark Messages As Read';
    constructor(public messageIds?: number[]) {} // Optional: mark specific messages, or all if not provided
}

export class DeleteMessageAction {
    static readonly type = '[Chat] Delete Message';
    constructor(public messageId: number) {}
}

@NgxsState<ChatStateModel>({
    name: 'chatState',
    defaults: {
        currentEventId: null,
        messageHierarchy: {},
        unreadCount: 0,
        currentParentId: null,
        pinThreadMapping: {},
        chatHistoryLoadedAt: null,
        currentParticipantId: null,
        readMessageIds: new Set<number>(),
    },
})
@Injectable()
export class ChatState {
    @Selector()
    static getCurrentEventId(state: ChatStateModel): number | null {
        return state.currentEventId;
    }

    @Selector()
    static getMessageHierarchy(state: ChatStateModel): { [parentId: number]: ChatMessage[] } {
        return state.messageHierarchy;
    }

    @Selector()
    static getThreadMessages(state: ChatStateModel, threadId: number): ChatMessage[] {
        return state.messageHierarchy[threadId] || [];
    }

    @Selector()
    static getVisibleMessages(state: ChatStateModel): ChatMessage[] {
        let messagesToShow: ChatMessage[] = [];

        // If in thread mode, show messages from the specific thread
        if (state.currentParentId) {
            // Find the parent message in hierarchy
            let parentMessage: ChatMessage | undefined;
            for (const parentId in state.messageHierarchy) {
                parentMessage = state.messageHierarchy[Number(parentId)].find(m => m.id === state.currentParentId);
                if (parentMessage) {
                    break;
                }
            }

            const threadMessages = state.messageHierarchy[state.currentParentId] || [];
            messagesToShow = parentMessage ? [parentMessage, ...threadMessages] : threadMessages;
        } else {
            // Show root messages (messages without parentId)
            messagesToShow = state.messageHierarchy[0] || [];
        }

        return messagesToShow;
    }

    @Selector()
    static getUnreadCount(state: ChatStateModel): number {
        return state.unreadCount;
    }

    @Selector()
    static isInThreadMode(state: ChatStateModel): boolean {
        return state.currentParentId !== null;
    }

    @Selector()
    static getCurrentParentId(state: ChatStateModel): number | null {
        return state.currentParentId;
    }

    @Selector()
    static getPinThreadMapping(state: ChatStateModel): { [pinId: string]: number } {
        return state.pinThreadMapping;
    }

    @Selector([ChatState])
    static getThreadIdForPin(state: ChatStateModel) {
        return (pinId: string): number | null => {
            return state.pinThreadMapping[pinId] || null;
        };
    }

    @Action(SetCurrentEventAction)
    setCurrentEvent(ctx: StateContext<ChatStateModel>, action: SetCurrentEventAction): void {
        ctx.patchState({
            currentEventId: action.eventId,
            currentParticipantId: action.participantId,
            messageHierarchy: {},
            currentParentId: null,
            pinThreadMapping: {},
            unreadCount: 0,
            chatHistoryLoadedAt: null,
            readMessageIds: new Set<number>(),
        });
    }

    @Action(SetMessagesAction)
    setMessages(ctx: StateContext<ChatStateModel>, action: SetMessagesAction): void {
        // Update Lamport clock with latest timestamps
        if (action.messages.length > 0) {
            const maxLamportTimestamp = Math.max(...action.messages.map(m => m.lamportTimestamp));
            CRDTHelper.updateClock(maxLamportTimestamp);
        }

        // Build hierarchical structure
        const messageHierarchy: { [parentId: number]: ChatMessage[] } = {};

        // Group messages by parentId
        action.messages.forEach(message => {
            const parentId = message.parentId || 0; // 0 for root messages
            if (!messageHierarchy[parentId]) {
                messageHierarchy[parentId] = [];
            }
            messageHierarchy[parentId].push(message);
        });

        // Sort each thread chronologically
        Object.keys(messageHierarchy).forEach(parentId => {
            messageHierarchy[Number(parentId)] = CRDTHelper.sortMessages(messageHierarchy[Number(parentId)]);
        });

        // Build pin to thread mapping from root messages (parentId = 0)
        const pinThreadMapping: { [pinId: string]: number } = {};
        const rootMessages = messageHierarchy[0] || [];
        rootMessages.forEach(message => {
            if (message.referenceId) {
                pinThreadMapping[message.referenceId] = message.id;
            }
        });

        ctx.patchState({
            messageHierarchy: messageHierarchy,
            pinThreadMapping: pinThreadMapping,
            chatHistoryLoadedAt: Date.now(), // Mark when chat history was loaded
        });
    }

    @Action(AddMessageAction)
    addMessage(ctx: StateContext<ChatStateModel>, action: AddMessageAction): void {
        const state = ctx.getState();

        // Check if message already exists in hierarchy
        let exists = false;
        let shouldIncrementUnreadCount = false;

        // Check all hierarchy levels for existing message
        for (const parentId in state.messageHierarchy) {
            const existingIndex = state.messageHierarchy[Number(parentId)].findIndex(m => m.id === action.message.id);
            if (existingIndex !== -1) {
                exists = true;
                break;
            }
        }

        // Only count as unread if:
        // 1. Message doesn't already exist
        // 2. Chat history has been loaded (chatHistoryLoadedAt is set)
        // 3. Message was created after chat history was loaded
        // 4. Message is NOT from the current participant (don't count own messages)
        // 5. Message has not been marked as read
        if (
            !exists &&
            state.chatHistoryLoadedAt !== null &&
            action.message.participantId !== state.currentParticipantId &&
            !state.readMessageIds.has(action.message.id)
        ) {
            const messageCreatedAt = new Date(action.message.sentAt).getTime();
            if (messageCreatedAt > state.chatHistoryLoadedAt) {
                shouldIncrementUnreadCount = true;
            }
        }

        // Update Lamport clock
        CRDTHelper.updateClock(action.message.lamportTimestamp);

        // Update hierarchy
        const parentId = action.message.parentId || 0;
        const messageHierarchy = { ...state.messageHierarchy };

        if (!messageHierarchy[parentId]) {
            messageHierarchy[parentId] = [];
        }

        if (exists) {
            // Update existing message in hierarchy
            const existingHierarchyIndex = messageHierarchy[parentId].findIndex(m => m.id === action.message.id);
            if (existingHierarchyIndex !== -1) {
                messageHierarchy[parentId] = [...messageHierarchy[parentId]];
                messageHierarchy[parentId][existingHierarchyIndex] = action.message;
            } else {
                // Message moved to different parent, remove from old location and add to new
                Object.keys(messageHierarchy).forEach(key => {
                    messageHierarchy[Number(key)] = messageHierarchy[Number(key)].filter(m => m.id !== action.message.id);
                });
                messageHierarchy[parentId] = [...messageHierarchy[parentId], action.message];
            }
        } else {
            // Add new message to hierarchy
            messageHierarchy[parentId] = [...messageHierarchy[parentId], action.message];
        }

        // Sort the thread
        messageHierarchy[parentId] = CRDTHelper.sortMessages(messageHierarchy[parentId]);

        // Update pin thread mapping if this is a root message with referenceId
        const updatedPinThreadMapping = { ...state.pinThreadMapping };
        if (action.message.referenceId && !action.message.parentId) {
            updatedPinThreadMapping[action.message.referenceId] = action.message.id;
        }

        ctx.patchState({
            messageHierarchy: messageHierarchy,
            pinThreadMapping: updatedPinThreadMapping,
            unreadCount: shouldIncrementUnreadCount ? state.unreadCount + 1 : state.unreadCount,
        });
    }

    @Action(DeleteMessageAction)
    deleteMessage(ctx: StateContext<ChatStateModel>, action: DeleteMessageAction): void {
        const state = ctx.getState();

        // Find the message to delete in hierarchy
        let messageToDelete: ChatMessage | undefined;
        for (const parentId in state.messageHierarchy) {
            messageToDelete = state.messageHierarchy[Number(parentId)].find(m => m.id === action.messageId);
            if (messageToDelete) {
                break;
            }
        }

        if (!messageToDelete) {
            return;
        }

        let messagesToDelete = [action.messageId];

        // If this is a parent message (no parentId), find and delete all child messages
        if (!messageToDelete.parentId) {
            const childMessages = state.messageHierarchy[action.messageId] || [];
            messagesToDelete = messagesToDelete.concat(childMessages.map(m => m.id));
        }

        // Update hierarchy by removing deleted messages
        const messageHierarchy = { ...state.messageHierarchy };

        // Remove from appropriate hierarchy levels
        Object.keys(messageHierarchy).forEach(parentIdKey => {
            const parentId = Number(parentIdKey);
            messageHierarchy[parentId] = messageHierarchy[parentId].filter(m => !messagesToDelete.includes(m.id));
        });

        // If deleting a parent message, remove its thread entry entirely
        if (!messageToDelete.parentId && messageHierarchy[action.messageId]) {
            delete messageHierarchy[action.messageId];
        }

        // Update pin thread mapping - remove mapping if the parent thread is deleted
        const updatedPinThreadMapping = { ...state.pinThreadMapping };
        if (!messageToDelete.parentId && messageToDelete.referenceId) {
            delete updatedPinThreadMapping[messageToDelete.referenceId];
        }

        // Exit thread mode if we're deleting the current parent thread
        let currentParentId = state.currentParentId;
        if (currentParentId === action.messageId || messagesToDelete.includes(currentParentId || 0)) {
            currentParentId = null;
        }

        ctx.patchState({
            messageHierarchy: messageHierarchy,
            pinThreadMapping: updatedPinThreadMapping,
            currentParentId: currentParentId,
        });
    }

    @Action(SetThreadModeAction)
    setThreadMode(ctx: StateContext<ChatStateModel>, action: SetThreadModeAction): void {
        ctx.patchState({
            currentParentId: action.parentId,
        });
    }

    @Action(MarkMessagesAsReadAction)
    markMessagesAsRead(ctx: StateContext<ChatStateModel>, action: MarkMessagesAsReadAction): void {
        const state = ctx.getState();
        const updatedReadMessageIds = new Set(state.readMessageIds);

        if (action.messageIds && action.messageIds.length > 0) {
            // Mark specific messages as read
            action.messageIds.forEach(id => updatedReadMessageIds.add(id));
        } else {
            // Mark all visible messages as read (get all message IDs from hierarchy)
            Object.keys(state.messageHierarchy).forEach(parentId => {
                state.messageHierarchy[Number(parentId)].forEach(message => {
                    updatedReadMessageIds.add(message.id);
                });
            });
        }

        // Recalculate unread count: count messages that are:
        // 1. Created after chatHistoryLoadedAt
        // 2. Not from current participant
        // 3. Not in readMessageIds set
        let newUnreadCount = 0;
        if (state.chatHistoryLoadedAt !== null) {
            Object.keys(state.messageHierarchy).forEach(parentId => {
                state.messageHierarchy[Number(parentId)].forEach(message => {
                    const messageCreatedAt = new Date(message.sentAt).getTime();
                    if (
                        messageCreatedAt > state.chatHistoryLoadedAt! &&
                        message.participantId !== state.currentParticipantId &&
                        !updatedReadMessageIds.has(message.id)
                    ) {
                        newUnreadCount++;
                    }
                });
            });
        }

        ctx.patchState({
            readMessageIds: updatedReadMessageIds,
            unreadCount: newUnreadCount,
        });
    }
}
