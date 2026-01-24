import { Injectable, OnDestroy, NgZone } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, Subject, EMPTY } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../auth/auth.service';

export interface EventNotification {
    id: number;
    accountId: number;
    title: string;
    description?: string;
    eventType: string[];
    status: string;
    startDate: string;
    endDate?: string;
    eventCommanderId: number;
    eventCommanderName?: string;
    timestamp: string;
}

@Injectable({
    providedIn: 'root',
})
export class RealTimeNotificationService implements OnDestroy {
    private readonly baseUrl = environment.baseUrl;
    private eventSource: EventSource | null = null;
    private destroy$ = new Subject<void>();

    private _activeEvent$ = new BehaviorSubject<EventNotification | null>(null);
    private _connectionStatus$ = new BehaviorSubject<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');

    public readonly activeEvent$ = this._activeEvent$.asObservable();
    public readonly connectionStatus$ = this._connectionStatus$.asObservable();

    constructor(
        private http: HttpClient,
        private ngZone: NgZone,
        private authService: AuthService
    ) {}

    /**
     * Start listening to real-time event notifications
     */
    startListening(): void {
        if (this.eventSource) {
            this.stopListening();
        }

        this._connectionStatus$.next('connecting');

        // Get temporary SSE token and create EventSource for Server-Sent Events
        this.http
            .get<{ token: string; expiresIn: number }>(`${this.baseUrl}/real-time-notifications/sse-token`)
            .pipe(
                catchError(error => {
                    console.error('Failed to get SSE token:', error);
                    this._connectionStatus$.next('error');
                    return EMPTY;
                })
            )
            .subscribe(sseTokenResponse => {
                if (!sseTokenResponse?.token) {
                    console.error('Invalid SSE token response');
                    this._connectionStatus$.next('error');
                    return;
                }

                this.eventSource = new EventSource(`${this.baseUrl}/real-time-notifications/events?token=${sseTokenResponse.token}`, {
                    withCredentials: true,
                });

                this.setupEventSourceHandlers();
            });
    }

    private setupEventSourceHandlers(): void {
        if (!this.eventSource) return;

        this.eventSource.onopen = () => {
            this.ngZone.run(() => {
                this._connectionStatus$.next('connected');
                console.log('Real-time notification connection established');
            });
        };

        // Handle all events through the generic 'event' listener
        this.eventSource.addEventListener('event', event => {
            this.ngZone.run(() => {
                try {
                    const data = JSON.parse(event.data);

                    switch (data.type) {
                        case 'emergency-event-active':
                            this._activeEvent$.next(data.event);
                            console.log('Active event found:', data.event.title);
                            break;

                        case 'emergency-event-none':
                            this._activeEvent$.next(null);
                            console.log('No active events');
                            break;

                        case 'emergency-event-started':
                            this._activeEvent$.next(data.event);
                            console.log('New emergency event started:', data.event.title);
                            break;

                        case 'emergency-event-ended':
                            this._activeEvent$.next(null);
                            console.log('Emergency event ended');
                            break;

                        default:
                            console.debug('Unknown event type:', data.type);
                            break;
                    }
                } catch (error) {
                    console.error('Error parsing event:', error);
                }
            });
        });

        // Handle heartbeat separately
        this.eventSource.addEventListener('heartbeat', event => {
            // Just log for debugging, no need to update UI
            console.debug('Heartbeat received');
        });

        this.eventSource.addEventListener('error', event => {
            this.ngZone.run(() => {
                this._connectionStatus$.next('error');
                console.error('EventSource error:', event);
            });
        });

        this.eventSource.onerror = error => {
            this.ngZone.run(() => {
                this._connectionStatus$.next('error');
                console.error('EventSource connection error:', error);

                // Auto-retry connection after 5 seconds if user is still authenticated
                setTimeout(() => {
                    if (this.authService.getAuthToken()) {
                        console.log('Retrying real-time notification connection...');
                        this.startListening();
                    }
                }, 5000);
            });
        };
    }

    /**
     * Stop listening to real-time notifications
     */
    stopListening(): void {
        if (this.eventSource) {
            this.eventSource.close();
            this.eventSource = null;
        }
        this._connectionStatus$.next('disconnected');
    }

    /**
     * Get current active event (REST API call)
     */
    getActiveEvent(): Observable<{ event: EventNotification | null }> {
        return this.http.get<{ event: EventNotification | null }>(`${this.baseUrl}/real-time-notifications/active-event`).pipe(
            catchError(error => {
                console.error('Error fetching active event:', error);
                return EMPTY;
            })
        );
    }


    /**
     * Get current active event without subscribing to updates
     */
    getCurrentActiveEvent(): EventNotification | null {
        return this._activeEvent$.value;
    }

    /**
     * Check if there is an active event
     */
    hasActiveEvent(): boolean {
        return this._activeEvent$.value !== null;
    }

    ngOnDestroy(): void {
        this.stopListening();
        this.destroy$.next();
        this.destroy$.complete();
    }
}
