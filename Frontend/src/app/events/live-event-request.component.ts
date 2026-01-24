import { Component, OnInit, OnDestroy } from '@angular/core';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { EmergencyEvent, EmergencyEventParticipant } from '../models/event';
import { EmergencyEventSocketService, SocketMessage, ConnectionState } from './emergency-event-socket.service';
import { Subject, takeUntil } from 'rxjs';
import { plainToClass } from 'class-transformer';
import { LiveEventComponent } from './live-event.component';
import { AuthService } from '../auth/auth.service';
import { Roles } from '../models/helpers/role.helper';
import { Router } from '@angular/router';

@Component({
    templateUrl: './live-event-request.component.html',
    providers: [EmergencyEventSocketService],
})
export class LiveEventRequestComponent implements OnInit, OnDestroy {
    event: EmergencyEvent = new EmergencyEvent();
    connectionStatus: 'connecting' | 'requesting' | 'pending' | 'error' = 'connecting';
    errorMessage = '';

    private readonly destroy$ = new Subject<void>();

    amIAdmin(): boolean {
        return this.authService.isImpersonating() || this.authService.getRoleId() === Roles.Principal;
    }

    constructor(
        private modal: NzModalRef,
        private router: Router,
        private modalService: NzModalService,
        private socketService: EmergencyEventSocketService,
        private authService: AuthService
    ) {
        // Get modal data and initialize event
        const data = this.modal.getConfig().nzData || {};
        this.event = data.event;
    }

    ngOnInit(): void {
        this.initializeAccessRequest();
    }

    ngOnDestroy(): void {
        this.socketService.disconnect();
        this.destroy$.next();
        this.destroy$.complete();
    }

    private initializeAccessRequest(): void {
        if (!this.event.id) {
            this.setError('Invalid event data');
            return;
        }

        // Connect to socket without participant ID
        this.socketService.connect(this.event.id);

        // Subscribe to connection status
        this.socketService.connectionState$.pipe(takeUntil(this.destroy$)).subscribe(status => {
            this.handleConnectionStatus(status);
        });

        // Subscribe to messages
        this.socketService.messages$.pipe(takeUntil(this.destroy$)).subscribe(message => {
            this.handleSocketMessage(message);
        });
    }

    private handleConnectionStatus(status: ConnectionState): void {
        switch (status.status) {
            case 'connecting':
                this.connectionStatus = 'connecting';
                break;
            case 'connected':
                this.connectionStatus = 'requesting';
                // Send access request once connected
                this.socketService.requestAccess(this.amIAdmin());
                // Only show pending state for non-admin users
                if (!this.amIAdmin()) {
                    setTimeout(() => {
                        this.connectionStatus = 'pending';
                    }, 1000);
                }
                break;
            case 'error':
                this.setError(status.error || 'Connection failed');
                break;
            case 'disconnected':
                if (this.connectionStatus !== 'error') {
                    this.setError('Connection lost');
                }
                break;
        }
    }

    private handleSocketMessage(message: SocketMessage): void {
        let errorMessage = '';
        switch (message.type) {
            case 'access-approved':
                this.handleAccessApproved(message);
                break;
            case 'access-denied':
                this.handleAccessDenied(message);
                break;
            case 'error':
                errorMessage = (message.data as { message: string }).message || 'Unknown error occurred';
                this.setError(errorMessage);
                break;
        }
    }

    private handleAccessApproved(message: SocketMessage): void {
        const participantData = message.data as { participant: EmergencyEventParticipant };

        if (participantData?.participant) {
            // Check if this approval is for the current user
            const currentUserId = this.authService.getUserId();
            if (participantData.participant.userId !== currentUserId) {
                // This approval is for a different user, ignore it
                return;
            }

            // Update event with new participant
            const newParticipant = plainToClass(EmergencyEventParticipant, participantData.participant);
            this.event.participants = this.event.participants || [];
            this.event.participants.push(newParticipant);

            // Close this modal and open the main live event component
            this.modal.destroy({ action: 'access-granted' });

            // Disconnect socket
            this.socketService.disconnect();

            // Open main live event component with updated event data
            this.modalService
                .create({
                    nzTitle: '',
                    nzContent: LiveEventComponent,
                    nzWidth: '98%',
                    nzStyle: { top: '20px' },
                    nzBodyStyle: {
                        height: 'calc(100vh - 40px)',
                        padding: '0',
                    },
                    nzFooter: null,
                    nzClosable: false,
                    nzMaskClosable: false,
                    nzData: {
                        event: this.event,
                        isGuest: false,
                    },
                })
                .afterClose.subscribe(() => {
                    this.router.navigate([this.router.url.split('?')[0]]);
                });
        }
    }

    private handleAccessDenied(message: SocketMessage): void {
        // Check if this denial is for the current user
        const denialData = message.data as { userId: number };
        const currentUserId = this.authService.getUserId();

        if (denialData?.userId && denialData.userId !== currentUserId) {
            // This denial is for a different user, ignore it
            return;
        }

        this.modalService.warning({
            nzTitle: 'Access Denied',
            nzContent: 'The admin has denied your access to this event.',
            nzOnOk: () => {
                this.modal.destroy({ action: 'access-denied' });
            },
        });
    }

    private setError(message: string): void {
        this.connectionStatus = 'error';
        this.errorMessage = message;
    }

    retryConnection(): void {
        this.connectionStatus = 'connecting';
        this.errorMessage = '';
        this.initializeAccessRequest();
    }

    cancelRequest(): void {
        this.modal.destroy({ action: 'cancelled' });
    }
}
