export interface ChatMessage {
    id: number;
    parentId?: number;
    eventId: number;
    participantId: number;
    message: string;
    photoUrls?: string[];
    sentAt: Date | string;
    referenceId?: string;
    // CRDT fields
    lamportTimestamp: number;
    nodeId: string;
    sequenceNumber: number;
    participant: ChatParticipant;
}

export interface ChatParticipant {
    id: number;
    eventId: number;
    userId?: number;
    isActive: boolean;
    isGuest: boolean;
    guestName?: string;
    guestEmail?: string;
    user?: {
        id: number;
        name: string;
    };
}
export interface ChatState {
    messages: ChatMessage[];
    isLoading: boolean;
    error: string | null;
}
