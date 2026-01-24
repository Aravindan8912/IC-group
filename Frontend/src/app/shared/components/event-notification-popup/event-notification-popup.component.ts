import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Router } from '@angular/router';
import { EventNotification } from '../../services/real-time-notification.service';

@Component({
    selector: 'app-event-notification-popup',
    templateUrl: './event-notification-popup.component.html',
})
export class EventNotificationPopupComponent {
    @Input() notification!: EventNotification;
    @Input() visible = false;
    @Input() title?: string;
    @Input() message?: string;
    @Input() actionText?: string;
    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() dismissed = new EventEmitter<void>();
    @Output() actionClicked = new EventEmitter<void>();

    constructor(private router: Router) {}

    get popupTitle(): string {
        return this.title || `Emergency Event: ${this.notification?.title}`;
    }

    get popupMessage(): string {
        return this.message || this.notification?.description || 'An emergency event has been initiated.';
    }

    get popupActionText(): string {
        return this.actionText || 'Join';
    }

    get eventTypeDisplay(): string {
        return this.notification?.eventType?.join(', ').toUpperCase() || '';
    }

    get eventStartTime(): string {
        if (!this.notification?.startDate) return '';
        return new Date(this.notification.startDate).toLocaleString();
    }

    get eventCommanderName(): string {
        return this.notification?.eventCommanderName || 'Unknown';
    }

    onDismiss(): void {
        this.visible = false;
        this.visibleChange.emit(false);
        this.dismissed.emit();
    }

    onActionClick(): void {
        this.actionClicked.emit();
        this.onDismiss();
    }
}
