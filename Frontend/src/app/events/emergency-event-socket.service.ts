import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Observer, Subject, filter, share, take } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { MapTab } from '../models/types/map-tab.type';
import { MapPin } from '../models/types/pin.type';
import { User } from '../models/user';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { ParticipantPermissions, ReportFormUpdated } from '../models/event';
import { SertOrganizationChart } from '../models/sert-organization-chart';
import { SertUpdateTeam, SertUpdateTeamUser, SyncSertUpdateType } from '../models/types/sert.type';

export interface SocketMessage {
    type:
        | 'map-tab-added'
        | 'map-tab-removed'
        | 'participant-added'
        | 'participant-joined'
        | 'participant-removed'
        | 'participant-permissions-updated'
        | 'participant-online'
        | 'participant-offline'
        | 'pin-added'
        | 'pin-updated'
        | 'pin-removed'
        | 'sert-organization-chart-updated'
        | 'sert-chart-update'
        | 'form-updated'
        | 'event-ended'
        | 'event-cancelled'
        | 'reconnection-full-data'
        | 'chat-message-sent'
        | 'chat-messages-history'
        | 'chat-message-deleted'
        | 'access-request'
        | 'access-approved'
        | 'access-denied'
        | 'error';
    eventId: number;
    data: unknown;
    participantId: number;
    timestamp: Date;
}

export interface ConnectionState {
    status: 'connecting' | 'connected' | 'disconnected' | 'error';
    error?: string;
    lastConnected?: Date;
}

export interface UserAccessRequest {
    requestId: string;
    userId: number;
    email: string;
    name: string;
    reason?: string;
    timestamp: Date;
}

@Injectable()
export class EmergencyEventSocketService implements OnDestroy {
    private socket: Socket | null = null;
    private readonly destroy$ = new Subject<void>();
    private readonly messageSubject = new Subject<SocketMessage>();
    private readonly connectionStateSubject = new BehaviorSubject<ConnectionState>({ status: 'disconnected' });
    private reconnectTimer: NodeJS.Timeout | null = null;
    private readonly reconnectAttempts = 5;
    private currentReconnectAttempt = 0;
    private eventId: number | null = null;
    private participantId: number | null = null;

    // Enhanced connection management
    private messageQueue: Array<{ type: string; data: any }> = [];
    private readonly maxReconnectDelay = 30000;
    private reconnectDelay = 1000;
    private pingTimer: NodeJS.Timeout | null = null;
    private readonly pingInterval = 25000;
    private lastPongReceived: Date = new Date();
    private connectionStartTime: Date | null = null;
    private isReconnecting = false;

    // Token refresh management (similar to HTTP interceptor pattern)
    private tokenRefreshInProgress = false;
    private tokenRefreshSubject: BehaviorSubject<string | null> = new BehaviorSubject<string | null>(null);

    constructor(private authService: AuthService) {}

    // Observable streams
    public readonly messages$ = this.messageSubject.asObservable().pipe(share());
    public readonly connectionState$ = this.connectionStateSubject.asObservable();

    /**
     * Connect to the WebSocket server for a specific event
     */
    connect(eventId: number, participantId?: number): void {
        this.eventId = eventId;
        this.participantId = participantId || null;
        this.currentReconnectAttempt = 0;
        this.createConnection();
    }

    /**
     * Create Socket.IO connection
     */
    private createConnection(): void {
        if (this.socket) {
            this.disconnectSocket(false); // Don't clear eventId/participantId during reconnection
        }

        this.connectionStateSubject.next({ status: 'connecting' });
        this.connectionStartTime = new Date();

        // Get or refresh authentication token before connecting
        this.getValidAuthToken().subscribe({
            next: authToken => {
                this.createSocketConnection(authToken);
            },
            error: error => {
                console.error('Failed to get valid auth token:', error);
                this.connectionStateSubject.next({
                    status: 'error',
                    error: 'Authentication failed',
                });
                this.scheduleReconnect();
            },
        });
    }

    /**
     * Get a valid authentication token, refreshing if necessary
     * This implements the same pattern as the HTTP interceptor
     */
    private getValidAuthToken(): Observable<string> {
        return new Observable((observer: Observer<string>) => {
            const authToken = this.authService.getAuthToken();

            if (!authToken) {
                observer.error('No authentication token available');
                return;
            }

            // Check if token refresh is already in progress
            if (this.tokenRefreshInProgress) {
                // Wait for the token refresh to complete
                this.tokenRefreshSubject
                    .pipe(
                        filter(token => token !== null),
                        take(1)
                    )
                    .subscribe({
                        next: token => {
                            observer.next(token!);
                            observer.complete();
                        },
                        error: err => observer.error(err),
                    });
                return;
            }

            // Try to use the current token first
            // If connection fails with auth error, it will be handled in connect_error handler
            observer.next(authToken);
            observer.complete();
        });
    }

    /**
     * Refresh token and return the new token
     * This implements the same pattern as the HTTP interceptor
     */
    private refreshAuthToken(): Observable<string> {
        return new Observable((observer: Observer<string>) => {
            if (this.tokenRefreshInProgress) {
                // If refresh is already in progress, wait for it
                this.tokenRefreshSubject
                    .pipe(
                        filter(token => token !== null),
                        take(1)
                    )
                    .subscribe({
                        next: token => {
                            observer.next(token!);
                            observer.complete();
                        },
                        error: err => observer.error(err),
                    });
                return;
            }

            // Set refresh in progress
            this.tokenRefreshInProgress = true;
            this.tokenRefreshSubject.next(null);

            // Call the refresh token endpoint
            this.authService.refreshTokens().subscribe({
                next: authUser => {
                    this.tokenRefreshInProgress = false;
                    this.tokenRefreshSubject.next(authUser.authToken);
                    observer.next(authUser.authToken);
                    observer.complete();
                },
                error: err => {
                    this.tokenRefreshInProgress = false;
                    this.tokenRefreshSubject.next(null);
                    observer.error(err);
                },
            });
        });
    }

    /**
     * Create the actual Socket.IO connection with the provided token
     */
    private createSocketConnection(authToken: string): void {
        try {
            console.log(`Connecting to emergency event socket with eventId: ${this.eventId}, participantId: ${this.participantId}`);

            // Create Socket.IO connection with namespace and query params
            this.socket = io(`${environment.socketUrl}/emergency-events`, {
                path: '/emergency-events/socket.io',
                query: {
                    eventId: this.eventId?.toString() || '',
                },
                auth: {
                    token: authToken,
                },
                extraHeaders: {
                    Authorization: `Bearer ${authToken}`,
                },
                autoConnect: false,
                reconnection: false, // Handle reconnection manually
                timeout: 10000, // Reduce timeout for faster error detection
                forceNew: true,
                transports: ['websocket', 'polling'], // Allow fallback to polling
            });

            this.socket.on('connect', () => {
                console.log('Emergency Event Socket.IO connected');

                // Mark connection time to detect immediate disconnects (auth failures)
                this.connectionStartTime = new Date();

                this.connectionStateSubject.next({
                    status: 'connected',
                    lastConnected: new Date(),
                });

                // Reset reconnection state on successful connection
                this.currentReconnectAttempt = 0;
                this.reconnectDelay = 1000;
                this.isReconnecting = false;
                this.lastPongReceived = new Date();

                // Clear any pending reconnect timer
                if (this.reconnectTimer) {
                    clearTimeout(this.reconnectTimer);
                    this.reconnectTimer = null;
                }

                // Process queued messages
                this.processMessageQueue();

                // Start ping monitoring
                this.startPingMonitoring();
            });

            // Listen for all message types
            const messageTypes: SocketMessage['type'][] = [
                'map-tab-added',
                'map-tab-removed',
                'participant-added',
                'participant-joined',
                'participant-removed',
                'participant-permissions-updated',
                'participant-online',
                'participant-offline',
                'pin-added',
                'pin-updated',
                'pin-removed',
                'sert-organization-chart-updated',
                'sert-chart-update',
                'form-updated',
                'event-ended',
                'event-cancelled',
                'reconnection-full-data',
                'chat-message-sent',
                'chat-messages-history',
                'chat-message-deleted',
                'access-request',
                'access-approved',
                'access-denied',
            ];

            messageTypes.forEach(type => {
                this.socket!.on(type, (message: SocketMessage) => {
                    this.messageSubject.next(message);
                });
            });

            this.socket.on('error', (error: any) => {
                console.error('Socket.IO error:', error);
                this.messageSubject.next({
                    type: 'error',
                    eventId: this.eventId || 0,
                    data: error,
                    participantId: this.participantId || 0,
                    timestamp: new Date(),
                });
            });

            this.socket.on('disconnect', (reason: string) => {
                console.log('Socket.IO disconnected:', reason);
                this.connectionStateSubject.next({ status: 'disconnected' });
                this.stopPingMonitoring();

                // Schedule reconnection for non-manual disconnects
                if (reason !== 'io client disconnect' && !this.destroy$.closed) {
                    // Check if disconnect happened immediately after connection (< 2 seconds)
                    // This usually indicates authentication failure
                    const timeSinceConnect = this.connectionStartTime
                        ? new Date().getTime() - this.connectionStartTime.getTime()
                        : Infinity;

                    if (reason === 'io server disconnect' && timeSinceConnect < 2000) {
                        console.warn('Immediate disconnect detected - likely auth failure, attempting token refresh');
                        this.handleAuthError();
                        return;
                    }

                    console.log(`Disconnected due to: ${reason}, scheduling reconnect...`);
                    // Small delay before reconnecting to avoid immediate retry
                    setTimeout(() => {
                        if (!this.destroy$.closed) {
                            this.scheduleReconnect();
                        }
                    }, 500);
                }
            });

            this.socket.on('connect_error', (error: Error) => {
                console.error('Socket.IO connection error:', error);
                this.connectionStateSubject.next({
                    status: 'error',
                    error: error.message || 'Failed to connect',
                });

                if (!this.destroy$.closed) {
                    // Handle token refresh on auth errors
                    if (error.message?.includes('auth') || error.message?.includes('token')) {
                        this.handleAuthError();
                    } else {
                        console.log('Connection error, scheduling reconnect...');
                        this.handleConnectionError(error);
                    }
                }
            });

            // Handle ping/pong for connection health
            this.socket.on('ping', () => {
                this.socket?.emit('pong', { timestamp: new Date() });
            });

            this.socket.on('pong', () => {
                this.lastPongReceived = new Date();
            });

            // Connect the socket
            this.socket.connect();
        } catch (error) {
            console.error('Error creating Socket.IO connection:', error);
            this.connectionStateSubject.next({
                status: 'error',
                error: 'Failed to create connection',
            });
        }
    }

    /**
     * Send a message through Socket.IO
     */
    private send(type: string, data: any): void {
        if (this.socket && this.socket.connected) {
            this.socket.emit(type, data);
            this.reconnectDelay = 1000; // Reset delay on successful send
        } else {
            // Buffer messages during disconnect for non-critical operations
            if (this.shouldBufferMessage(type)) {
                this.messageQueue.push({ type, data });
                console.warn(`Socket disconnected, message '${type}' queued`);
            } else {
                console.error(`Socket.IO is not connected, cannot send '${type}'`);
            }
        }
    }

    /**
     * Add a map tab to the event
     */
    addMapTab(mapTab: MapTab): void {
        // Make a copy of the mapTab to avoid mutation issues
        const mapTabCopy: any = { ...mapTab };
        // Remove pdfUrl and imageUrl before sending to avoid sending large data
        delete mapTabCopy.pdfUrl;
        delete mapTabCopy.imageUrl;
        this.send('map-tab-added', mapTabCopy);
    }

    /**
     * Remove a map tab from the event
     */
    removeMapTab(mapId: number): void {
        this.send('map-tab-removed', { mapId });
    }

    /**
     * Add a participant to the event
     */
    addParticipant(participant: User): void {
        this.send('participant-added', participant);
    }

    /**
     * Notify that a participant has joined the event
     */
    participantJoined(participantId: number): void {
        this.send('participant-joined', { participantId });
    }

    /**
     * Remove a participant from the event
     */
    removeParticipant(participantId: number): void {
        this.send('participant-removed', { participantId });
    }

    /**
     * Update the permissions of a participant
     * @param participantId of the participant
     * @param permissions for the participant
     */
    updateParticipantPermissions(participantId: number, permissions: ParticipantPermissions) {
        this.send('participant-permissions-updated', { participantId, permissions });
    }

    /**
     * Add a pin to a map
     */
    addPin(mapId: number, pin: MapPin): void {
        this.send('pin-added', { mapId, pin });
    }

    /**
     * Update a pin on a map
     */
    updatePin(mapId: number, pin: MapPin): void {
        this.send('pin-updated', { mapId, pin });
    }

    /**
     * Sert organization chart updated
     */
    sertOrgChartUpdated(sert: SertOrganizationChart): void {
        this.send('sert-organization-chart-updated', sert);
    }

    /**
     * Send a report form update
     * @param reportFormUpdated contains the updated report form data
     */
    sendReportFormUpdated(reportFormUpdated: ReportFormUpdated) {
        this.send('form-updated', reportFormUpdated);
    }

    /**
     * Send SERT chart update (incremental update)
     */
    sendSertChartUpdate(type: SyncSertUpdateType, data: SertUpdateTeam | SertUpdateTeamUser): void {
        this.send('sert-chart-update', { type, data });
    }

    /**
     * Remove a pin from a map
     */
    removePin(mapId: number, pinId: string): void {
        this.send('pin-removed', { mapId, pinId });
    }

    /**
     * End the event
     */
    endEvent(): void {
        this.send('event-ended', { endDate: new Date() });
    }

    /**
     * Cancel the event
     */
    cancelEvent(): void {
        this.send('event-cancelled', { endDate: new Date() });
    }

    /**
     * Send a chat message
     */
    sendChatMessage(message: string, lamportTimestamp?: number, parentId?: number, photoUrls?: string[]): void {
        const payload: any = { message, lamportTimestamp };
        if (parentId !== undefined) {
            payload.parentId = parentId;
        }
        if (photoUrls && photoUrls.length > 0) {
            payload.photoUrls = photoUrls;
        }
        this.send('chat-message-send', payload);
    }

    /**
     * Get chat messages
     */
    getChatMessages(limit = 50, offset = 0, parentId?: number, referenceId?: string): void {
        const payload: any = { limit, offset };
        if (parentId !== undefined) {
            payload.parentId = parentId;
        }
        if (referenceId !== undefined) {
            payload.referenceId = referenceId;
        }
        this.send('chat-messages-get', payload);
    }

    /**
     * Delete a chat message
     */
    deleteChatMessage(messageId: number): void {
        this.send('chat-message-delete', { messageId });
    }

    /**
     * Request access to join event (sent by user requesting access)
     */
    requestAccess(isAdmin: boolean): void {
        this.send('access-request', {
            userId: this.authService.getUserId(),
            eventId: this.eventId,
            isAdmin,
        });
    }

    /**
     * Approve access request (sent by event initiator)
     */
    approveAccess(user: User): void {
        this.send('access-approved', { user });
    }

    /**
     * Deny access request (sent by event initiator)
     */
    denyAccess(userId: number): void {
        this.send('access-denied', { userId });
    }

    /**
     * Get filtered message stream by type
     */
    getMessagesByType(type: SocketMessage['type']): Observable<SocketMessage> {
        return this.messages$.pipe(filter(message => message.type === type));
    }

    /**
     * Disconnect from Socket.IO
     */
    disconnect(): void {
        this.disconnectSocket(true); // Full disconnect, clear eventId/participantId
    }

    /**
     * Internal method to disconnect socket with option to preserve connection context
     */
    private disconnectSocket(clearContext = false): void {
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        this.stopPingMonitoring();

        if (clearContext) {
            this.messageQueue = []; // Clear queued messages only on full disconnect
            this.isReconnecting = false;
            this.currentReconnectAttempt = 0;
            this.reconnectDelay = 1000;
        }

        if (this.socket) {
            this.socket.removeAllListeners();
            this.socket.disconnect();
            this.socket = null;
        }

        if (clearContext) {
            this.eventId = null;
            this.participantId = null;
        }

        this.connectionStateSubject.next({ status: 'disconnected' });
    }

    ngOnDestroy(): void {
        this.disconnect();
        this.destroy$.next();
        this.destroy$.complete();
        this.messageSubject.complete();
        this.connectionStateSubject.complete();
    }

    // Enhanced connection management methods

    private scheduleReconnect(): void {
        if (this.destroy$.closed) {
            return;
        }

        // Clear any existing reconnect timer
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = null;
        }

        // Don't schedule if already at max attempts
        if (this.currentReconnectAttempt >= this.reconnectAttempts) {
            console.error('Max reconnection attempts reached');
            this.connectionStateSubject.next({
                status: 'error',
                error: 'Max reconnection attempts reached',
            });
            this.isReconnecting = false;
            return;
        }

        if (!this.isReconnecting) {
            this.isReconnecting = true;
        }

        this.currentReconnectAttempt++;
        console.log(`Scheduling reconnect attempt ${this.currentReconnectAttempt}/${this.reconnectAttempts} in ${this.reconnectDelay}ms`);

        this.reconnectTimer = setTimeout(() => {
            if (!this.destroy$.closed && this.isReconnecting) {
                console.log(`Attempting reconnection ${this.currentReconnectAttempt}/${this.reconnectAttempts}`);
                this.createConnection();
                // Exponential backoff with jitter
                this.reconnectDelay = Math.min(this.reconnectDelay * 2 + Math.random() * 1000, this.maxReconnectDelay);
            }
        }, this.reconnectDelay);
    }

    private processMessageQueue(): void {
        if (this.messageQueue.length === 0) {
            return;
        }

        console.log(`Processing ${this.messageQueue.length} queued messages`);
        const queuedMessages = [...this.messageQueue];
        this.messageQueue = [];

        queuedMessages.forEach(({ type, data }) => {
            this.send(type, data);
        });
    }

    private shouldBufferMessage(type: string): boolean {
        // Buffer non-critical messages during disconnect
        const bufferableTypes = [
            'map-tab-added',
            'map-tab-removed',
            'participant-permissions-updated',
            'pin-added',
            'pin-updated',
            'pin-removed',
            'sert-organization-chart-updated',
            'sert-chart-update',
            'chat-message-sent',
            'access-approved',
            'access-denied',
        ];
        return bufferableTypes.includes(type);
    }

    private startPingMonitoring(): void {
        this.stopPingMonitoring();

        this.pingTimer = setInterval(() => {
            if (this.socket?.connected) {
                const now = new Date();
                const timeSinceLastPong = now.getTime() - this.lastPongReceived.getTime();

                if (timeSinceLastPong > 45000) {
                    // 45 seconds without pong
                    console.warn('Connection appears unhealthy, forcing reconnect');
                    this.socket.disconnect();
                    return;
                }

                // Send ping to server
                this.socket.emit('ping', { timestamp: now });
            }
        }, this.pingInterval);
    }

    private stopPingMonitoring(): void {
        if (this.pingTimer) {
            clearInterval(this.pingTimer);
            this.pingTimer = null;
        }
    }

    private handleAuthError(): void {
        console.warn('Authentication error detected, attempting token refresh');

        // Use the token refresh mechanism (same pattern as HTTP interceptor)
        this.refreshAuthToken().subscribe({
            next: authToken => {
                console.log('Token refreshed successfully, retrying connection');
                // Reset reconnect attempts since we got a fresh token
                this.currentReconnectAttempt = 0;
                this.reconnectDelay = 1000;
                // Retry connection with new token
                this.createSocketConnection(authToken);
            },
            error: err => {
                console.error('Token refresh failed, user needs to re-authenticate:', err);
                this.connectionStateSubject.next({
                    status: 'error',
                    error: 'Authentication failed, please refresh the page',
                });
                // Don't schedule reconnect if token refresh failed - user needs to log in again
                this.authService.logout();
            },
        });
    }

    /**
     * Handle specific connection errors like xhr poll error
     */
    private handleConnectionError(error: Error): void {
        const errorMessage = error.message?.toLowerCase() || '';

        if (errorMessage.includes('xhr poll') || errorMessage.includes('transport')) {
            console.warn('Network connectivity issue detected, will retry with longer delay');
            // For network issues, use a longer delay before retry
            this.reconnectDelay = Math.min(this.reconnectDelay * 1.5, 15000);
        } else if (errorMessage.includes('timeout')) {
            console.warn('Connection timeout detected');
        }

        this.scheduleReconnect();
    }

    /**
     * Get connection health info
     */
    getConnectionInfo(): {
        status: ConnectionState['status'];
        reconnectAttempt: number;
        queuedMessages: number;
        connectionDuration?: number;
    } {
        const state = this.connectionStateSubject.value;
        const connectionDuration =
            this.connectionStartTime && state.status === 'connected'
                ? new Date().getTime() - this.connectionStartTime.getTime()
                : undefined;

        return {
            status: state.status,
            reconnectAttempt: this.currentReconnectAttempt,
            queuedMessages: this.messageQueue.length,
            connectionDuration,
        };
    }

    /**
     * Force reconnection
     */
    forceReconnect(): void {
        console.log('Force reconnect requested');
        this.currentReconnectAttempt = 0;
        this.reconnectDelay = 1000;
        this.isReconnecting = false;

        if (this.socket?.connected) {
            this.socket.disconnect();
        } else {
            this.createConnection();
        }
    }
}
