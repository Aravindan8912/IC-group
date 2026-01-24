import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subject, takeUntil, finalize } from 'rxjs';

import { GuestService } from './guest.service';
import { GuestEventInfo, JoinAsGuestDto, GuestJoinResponse } from '../models/dto/guest-participant.dto';
import { LiveEventComponent } from '../events/live-event.component';
import { EmergencyEvent } from '../models/event';
import { EmergencyEventService } from '../events/emergency-event.service';
import { AuthService } from '../auth/auth.service';

@Component({
    templateUrl: './guest-join.component.html',
})
export class GuestJoinComponent implements OnInit, OnDestroy {
    private destroy$ = new Subject<void>();

    joinCode = '';
    eventInfo: GuestEventInfo | null = null;
    joinForm: FormGroup;
    loading = true;
    joining = false;
    hasJoined = false;
    error: string | null = null;
    eventModalVisible = false;
    joinResponse: GuestJoinResponse | null = null;

    constructor(
        private route: ActivatedRoute,
        private fb: FormBuilder,
        private guestService: GuestService,
        private modalService: NzModalService,
        private notification: NzNotificationService,
        private emergencyEventService: EmergencyEventService,
        private authService: AuthService
    ) {
        this.joinForm = this.fb.group({
            guestName: ['', [Validators.required, Validators.minLength(1)]],
            guestEmail: ['', [Validators.email]],
        });
    }

    ngOnInit(): void {
        this.joinCode = this.route.snapshot.paramMap.get('joinCode') || '';
        if (this.joinCode) {
            this.loadEventInfo();
        } else {
            this.error = 'Invalid join link';
            this.loading = false;
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private loadEventInfo(): void {
        this.guestService
            .getEventByJoinCode(this.joinCode)
            .pipe(
                takeUntil(this.destroy$),
                finalize(() => (this.loading = false))
            )
            .subscribe({
                next: eventInfo => {
                    this.eventInfo = eventInfo;

                    // Auto-fill and disable email field if email is embedded in join code
                    if (eventInfo.email) {
                        this.joinForm.patchValue({ guestEmail: eventInfo.email });
                        this.joinForm.get('guestEmail')?.disable();
                    }
                },
                error: error => {
                    this.error = 'Invalid or expired join link';
                    console.error('Error loading event info:', error);
                },
            });
    }

    onJoin(): void {
        if (!this.joinForm.valid || this.joining) {
            return;
        }

        this.joining = true;
        // Use getRawValue() to include disabled fields (like auto-filled email)
        const formValue: JoinAsGuestDto = this.joinForm.getRawValue();

        this.guestService
            .joinAsGuest(this.joinCode, formValue)
            .pipe(
                takeUntil(this.destroy$),
                finalize(() => (this.joining = false))
            )
            .subscribe({
                next: response => {
                    this.joinResponse = response;
                    this.hasJoined = true;

                    // Store the guest token as the auth token so existing services work
                    if (response.guestToken) {
                        this.authService.setGuestAuthToken(response.guestToken);
                    }

                    this.notification.success('Success', 'You have successfully joined the emergency event!');
                    // Auto-open the event modal after a short delay
                    setTimeout(() => this.openEventModal(), 1500);
                },
                error: error => {
                    this.notification.error('Error', 'Failed to join the event. Please try again.');
                    console.error('Error joining event:', error);
                },
            });
    }

    openEventModal(): void {
        if (!this.joinResponse || this.eventModalVisible) {
            return;
        }

        this.eventModalVisible = true;

        // Load the full event data and open the live event modal
        this.emergencyEventService
            .get(this.joinResponse.eventId)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (event: EmergencyEvent) => {
                    const modal = this.modalService.create({
                        nzTitle: '',
                        nzContent: LiveEventComponent,
                        nzWidth: '98%',
                        nzBodyStyle: { height: 'calc(100vh - 40px)', padding: '0' },
                        nzStyle: { top: '20px' },
                        nzFooter: null,
                        nzClosable: false,
                        nzMaskClosable: false,
                        nzData: {
                            event: event,
                            participantId: this.joinResponse!.participantId,
                            isGuest: true,
                        },
                    });

                    modal.afterClose.subscribe(() => {
                        this.eventModalVisible = false;
                    });
                },
                error: error => {
                    this.eventModalVisible = false;
                    this.notification.error('Error', 'Failed to load event details.');
                    console.error('Error loading event:', error);
                },
            });
    }

    reloadPage(): void {
        window.location.reload();
    }
}
