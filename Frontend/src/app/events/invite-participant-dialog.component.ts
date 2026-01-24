import { Component, Inject, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NzModalRef, NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { finalize } from 'rxjs';
import * as urls from '../utilities/urls';
import { InviteGuestResponse } from '../models/event';

@Component({
    templateUrl: './invite-participant-dialog.component.html',
})
export class InviteParticipantDialogComponent implements OnInit {
    loading = true;
    invitationGenerated = false;
    joinUrl = '';
    joinCode = '';
    emailTemplate = '';

    eventTitle: string;
    accountName: string;

    constructor(
        private http: HttpClient,
        private modal: NzModalRef,
        private notification: NzNotificationService,
        @Inject(NZ_MODAL_DATA) private data: { eventId: number; eventTitle: string; accountName: string }
    ) {
        this.eventTitle = data.eventTitle;
        this.accountName = data.accountName;
    }

    ngOnInit(): void {
        this.generateInvitation();
    }

    generateInvitation(): void {
        this.loading = true;
        this.invitationGenerated = false;

        this.http
            .post<InviteGuestResponse>(urls.EmergencyEventUrls.inviteGuest(this.data.eventId), {})
            .pipe(finalize(() => (this.loading = false)))
            .subscribe({
                next: response => {
                    this.joinUrl = '';
                    this.joinCode = '';
                    this.generateEmailTemplate();
                    this.invitationGenerated = true;
                    this.notification.success('Success', 'Guest invitation generated successfully!');
                },
                error: error => {
                    this.notification.error('Error', 'Failed to generate invitation. Please try again.');
                    console.error('Error generating invitation:', error);
                },
            });
    }

    private generateEmailTemplate(): void {
        this.emailTemplate = `Subject: Emergency Event Participation Invitation - ${this.eventTitle}

Dear Guest,

You have been invited to participate in an emergency event:

Event: ${this.eventTitle}
School/Organization: ${this.accountName}

To join this emergency event, please click on the following link:
${this.joinUrl}

When you click the link, you will be asked to enter your name and optionally your email address to join the event. Once joined, you will have access to the live emergency event interface where you can:

- View real-time updates and communications
- Access emergency maps and location information
- Participate in the emergency response coordination
- Communicate with other participants and event commanders

This invitation is valid for the duration of the emergency event. Please join as soon as possible to stay informed and assist with the emergency response.

If you have any questions or need assistance, please contact the event coordinator.

Thank you for your participation.

Best regards,
Emergency Response Team`;
    }

    copyToClipboard(text: string, label: string): void {
        navigator.clipboard.writeText(text).then(
            () => {
                this.notification.success('Copied', `${label} copied to clipboard!`);
            },
            err => {
                console.error('Could not copy text: ', err);
                this.notification.error('Error', 'Failed to copy to clipboard');
            }
        );
    }

    closeDialog(): void {
        this.modal.close();
    }
}
