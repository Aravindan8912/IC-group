import { ChatMessage } from '../models/chat';

export class CRDTHelper {
    private static lamportClock = 0;
    private static nodeId: string = CRDTHelper.generateNodeId();
    private static sequenceCounter = 0;

    /**
     * Generate a unique node ID for this client
     */
    private static generateNodeId(): string {
        // Use a combination of timestamp and random values
        const timestamp = Date.now().toString(36);
        const random = Math.random().toString(36).substring(2, 9);
        return `${timestamp}-${random}`;
    }

    /**
     * Generate CRDT metadata for a new message
     */
    static generateMessageCRDT(receivedLamportTimestamp?: number): {
        lamportTimestamp: number;
        nodeId: string;
        sequenceNumber: number;
    } {
        // Update Lamport clock: max(local_clock, received_timestamp) + 1
        if (receivedLamportTimestamp) {
            this.lamportClock = Math.max(this.lamportClock, receivedLamportTimestamp);
        }
        this.lamportClock++;

        // Increment sequence number for this node
        this.sequenceCounter++;

        return {
            lamportTimestamp: this.lamportClock,
            nodeId: this.nodeId,
            sequenceNumber: this.sequenceCounter,
        };
    }

    /**
     * Update Lamport clock when receiving a message
     */
    static updateClock(receivedLamportTimestamp: number): void {
        this.lamportClock = Math.max(this.lamportClock, receivedLamportTimestamp);
    }

    /**
     * Compare two messages for CRDT ordering
     * Returns: -1 if a < b, 1 if a > b, 0 if equal
     */
    static compareMessages(a: ChatMessage, b: ChatMessage): number {
        // First, compare by Lamport timestamp
        if (a.lamportTimestamp !== b.lamportTimestamp) {
            return a.lamportTimestamp - b.lamportTimestamp;
        }

        // If Lamport timestamps are equal, compare by node ID (lexicographic)
        if (a.nodeId !== b.nodeId) {
            return a.nodeId.localeCompare(b.nodeId);
        }

        // If same node, compare by sequence number
        if (a.sequenceNumber !== b.sequenceNumber) {
            return a.sequenceNumber - b.sequenceNumber;
        }

        // Final fallback: compare by database ID
        return a.id - b.id;
    }

    /**
     * Sort an array of messages using CRDT ordering
     */
    static sortMessages(messages: ChatMessage[]): ChatMessage[] {
        return messages.sort(this.compareMessages);
    }

    /**
     * Get current node ID
     */
    static getNodeId(): string {
        return this.nodeId;
    }

    /**
     * Get current Lamport clock value
     */
    static getLamportClock(): number {
        return this.lamportClock;
    }
}
