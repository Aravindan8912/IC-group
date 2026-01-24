export interface GuestEventInfo {
    eventId: number;
    eventTitle: string;
    accountName: string;
    email?: string;
}

export interface JoinAsGuestDto {
    guestName: string;
    guestEmail?: string;
}

export interface GuestJoinResponse {
    participantId: number;
    eventId: number;
    guestName: string;
    guestEmail?: string;
    joinedAt: Date;
    isActive: boolean;
    guestToken?: string;
}
