import { Component, OnInit, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Router } from '@angular/router';
import { RealTimeNotificationService, EventNotification } from '../../services/real-time-notification.service';
import { AuthService } from 'src/app/auth/auth.service';

@Component({
    selector: 'app-real-time-notification-manager',
    templateUrl: './real-time-notification-manager.component.html',
})
export class RealTimeNotificationManagerComponent implements OnInit, OnDestroy {
    private destroy$ = new Subject<void>();

    activeEvent: EventNotification | null = null;
    connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error' = 'disconnected';

    // Popup state
    showPopup = false;
    dismissedEventIds = new Set<number>(); // Track dismissed events
    currentUserId: number | null = null;

    constructor(
        private notificationService: RealTimeNotificationService,
        private authService: AuthService,
        private router: Router
    ) {}

    ngOnInit(): void {
        // Get current user ID
        this.currentUserId = this.authService.getUserId();

        // Subscribe to active event changes
        this.notificationService.activeEvent$.pipe(takeUntil(this.destroy$)).subscribe(event => {
            this.handleActiveEventUpdate(event);
        });

        // Subscribe to connection status
        this.notificationService.connectionStatus$.pipe(takeUntil(this.destroy$)).subscribe(status => {
            this.connectionStatus = status;
        });

        // Start listening for notifications
        this.notificationService.startListening();

        // Load initial active event
        this.loadInitialActiveEvent();
    }

    ngOnDestroy(): void {
        this.notificationService.stopListening();
        this.destroy$.next();
        this.destroy$.complete();
    }

    private handleActiveEventUpdate(newEvent: EventNotification | null): void {
        const wasActive = this.activeEvent !== null;
        const isActive = newEvent !== null;
        const previousEventId = this.activeEvent?.id;

        // Update active event
        this.activeEvent = newEvent;

        // Show popup for new active event if:
        // 1. Event is active
        // 2. Current user is NOT the event commander
        // 3. Event hasn't been dismissed by user OR it's a different event than was previously dismissed
        // 4. User is not currently viewing the event (URL check)
        if (isActive && newEvent) {
            const isEventCommander = this.currentUserId === newEvent.eventCommanderId;
            const hasBeenDismissed = this.dismissedEventIds.has(newEvent.id);
            const isDifferentEvent = previousEventId !== newEvent.id;
            const isViewingEvent = this.isCurrentlyViewingEvent(newEvent.id);

            if (!isEventCommander && (!hasBeenDismissed || isDifferentEvent) && !isViewingEvent) {
                this.showPopup = true;
            }
        }

        // When event ends, just dismiss any active popup and hide the notification bar
        if (wasActive && !isActive) {
            this.showPopup = false;
        }
    }

    private loadInitialActiveEvent(): void {
        this.notificationService
            .getActiveEvent()
            .pipe(takeUntil(this.destroy$))
            .subscribe(response => {
                this.activeEvent = response.event;
            });
    }

    // Event handlers
    onPopupDismissed(): void {
        this.showPopup = false;

        // Track that this event has been dismissed by the user
        if (this.activeEvent) {
            this.dismissedEventIds.add(this.activeEvent.id);
            console.log(`User dismissed event ${this.activeEvent.id}: ${this.activeEvent.title}`);
        }
    }

    onPopupActionClicked(): void {
        this.onPopupDismissed();
        // Navigate to emergency event if there's an active event
        if (this.activeEvent) {
            this.authService.joinEvent(this.activeEvent.id.toString());
        }
    }

    onNotificationBarClicked(): void {
        // Navigate to emergency event if there's an active event
        if (this.activeEvent) {
            this.authService.joinEvent(this.activeEvent.id.toString());
        }
    }

    // Public methods for external control
    public dismissAllNotifications(): void {
        this.showPopup = false;
        // Optionally clear dismissed events (uncomment if you want to reset dismissals)
        // this.dismissedEventIds.clear();
    }

    public forceRefresh(): void {
        this.loadInitialActiveEvent();
    }

    private isCurrentlyViewingEvent(eventId: number): boolean {
        const currentUrl = this.router.url;

        // Check if URL matches events/list?openEvent={eventId} pattern
        if (currentUrl.includes('events/list')) {
            const urlParams = new URLSearchParams(currentUrl.split('?')[1] || '');
            const openEventId = urlParams.get('openEvent');
            return openEventId === eventId.toString();
        }

        return false;
    }
}
