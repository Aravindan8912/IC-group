import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Router } from '@angular/router';
import { EventNotification } from '../../services/real-time-notification.service';

@Component({
    selector: 'app-event-notification-bar',
    templateUrl: './event-notification-bar.component.html',
})
export class EventNotificationBarComponent {
    @Input() activeEvent: EventNotification | null = null;
    @Output() notificationClicked = new EventEmitter<void>();

    constructor(private router: Router) {}

    get hasActiveEvent(): boolean {
        return this.activeEvent !== null;
    }

    get barColorClass(): string {
        // Emergency events are always critical priority
        return 'bg-red-600';
    }

    get textColorClass(): string {
        return 'text-white';
    }

    get eventTypeText(): string {
        if (!this.activeEvent || !this.activeEvent.eventType) return '';
        return this.activeEvent.eventType.join(', ').toUpperCase();
    }

    onBarClick(): void {
        this.notificationClicked.emit();
    }
}
