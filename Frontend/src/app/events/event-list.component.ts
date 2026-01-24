import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { LiveEventComponent } from './live-event.component';
import { LiveEventRequestComponent } from './live-event-request.component';
import { NumberHelper } from '../utilities/number.helper';
import { ActivatedRoute, Router } from '@angular/router';
import { EmergencyEventStatus, EventTypes } from '../models/types/event.type';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { EmergencyEvent, EmergencyEventParticipant, EmergencyEventSearch } from '../models/event';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { Store } from '@ngxs/store';
import { EmergencyEventService } from './emergency-event.service';
import { AddSearchState } from '../shared/states/search.state';
import { AuthService } from '../auth/auth.service';
import { User } from '../models/user';
import { Assert } from '../utilities/assert';
import { plainToClass } from 'class-transformer';
import { Roles } from '../models/helpers/role.helper';
import { SaveAsHelper } from '../utilities/save-as.helper';

@Component({
    templateUrl: './event-list.component.html',
})
export class EventListComponent implements OnInit {
    @ViewChild('tplInitiateEvent') tplInitiateEvent!: TemplateRef<any>;
    private static SEARCH_STATE_KEY = 'EventList';
    tableSearch = new NzTableSearch<EmergencyEventSearch>(new EmergencyEventSearch(), 'startDate', 'DESC');
    tableData = new NzTableData<EmergencyEvent>();
    presetRanges = DateTimeHelper.presetRanges;
    eventTypes = EventTypes;

    eventTypesColumn1: string[] = [];
    eventTypesColumn2: string[] = [];
    selectedEventTypes: string[] = [];
    customEventType = '';
    eventDescription = '';
    modal?: NzModalRef;
    downloadingEventId?: number;
    private accountId = 0;
    private openEventId?: number;

    constructor(
        private store: Store,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private authService: AuthService,
        private service: EmergencyEventService,
        private modalService: NzModalService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.openEventId = NumberHelper.toNumber(this.activatedRoute.snapshot.queryParams['openEvent']) || 0;
    }

    ngOnInit(): void {
        const middle = Math.ceil(this.eventTypes.length / 2);
        this.eventTypesColumn1 = this.eventTypes.slice(0, middle);
        this.eventTypesColumn2 = this.eventTypes.slice(middle);
        this.refresh();
    }

    onSortOrderChange(sortField: string, sortOrder: string | null): void {
        this.tableSearch.setSort(sortField, sortOrder);
        this.refresh();
    }

    onSearchClicked(): void {
        this.refresh();
    }

    onDateChange(dateRange: Date[]): void {
        this.tableSearch.search.dateRange = DateTimeHelper.setDayDuration(dateRange);
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<EmergencyEventSearch>(new EmergencyEventSearch(), 'startDate', 'DESC');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.accountId = this.accountId;
        this.service.getAll(this.tableSearch).subscribe((data: NzTableData<EmergencyEvent>) => {
            this.tableData = data;
            this.store.dispatch(new AddSearchState(EventListComponent.SEARCH_STATE_KEY, this.tableSearch));
            if (this.openEventId && this.tableData.data.length > 0) {
                const eventToOpen = this.tableData.data.find(e => e.id === this.openEventId);
                if (eventToOpen) {
                    this.onOpenLiveEventModal(eventToOpen);
                    this.openEventId = undefined;
                }
            }
        });
    }

    amIEventInitiator(event: EmergencyEvent): boolean {
        return event.eventCommanderId === this.authService.getUserId();
    }

    amIAdmin(): boolean {
        return this.authService.isImpersonating() || this.authService.getRoleId() === Roles.Principal;
    }

    hasAccess(event: EmergencyEvent): boolean {
        return (
            this.amIEventInitiator(event) || event.participants.some(p => p.userId === this.authService.getUserId() && p.isActive === true)
        );
    }

    onInitiateEventModal(): void {
        this.selectedEventTypes = [];
        this.customEventType = '';
        this.eventDescription = '';
        this.modal = this.modalService.create({
            nzTitle: 'Initiate an Event',
            nzContent: this.tplInitiateEvent,
            nzFooter: null,
            nzWidth: '500px',
        });
    }

    onSelectEventType(type: string): void {
        const index = this.selectedEventTypes.indexOf(type);
        if (index > -1) {
            this.selectedEventTypes.splice(index, 1);
        } else {
            this.selectedEventTypes.push(type);
        }
    }

    onSelectCustomEventType(): void {
        if (this.customEventType.trim()) {
            const customType = this.customEventType.trim();
            if (!this.selectedEventTypes.includes(customType)) {
                this.selectedEventTypes.push(customType);
            }
            this.customEventType = '';
        }
    }

    onCreateEvent(): void {
        if (this.selectedEventTypes.length > 0) {
            this.onOpenLiveEventModal(this.createEventFromTypes(this.selectedEventTypes));
        }
    }

    onOpenLiveEventModal(event: EmergencyEvent): void {
        this.modal?.close();

        const obs = Assert.isPositiveNumber(event.id) ? this.service.get(event.id) : this.service.create(event);
        obs.subscribe({
            next: (createdEvent: EmergencyEvent) => {
                const needsAccess = this.hasAccess(createdEvent) === false;

                if (needsAccess) {
                    // User needs to request access - open request component
                    this.modalService
                        .create({
                            nzTitle: `Request Access - ${createdEvent.title}`,
                            nzContent: LiveEventRequestComponent,
                            nzWidth: '600px',
                            nzStyle: { top: '20px' },
                            nzBodyStyle: { padding: '0' },
                            nzFooter: null,
                            nzClosable: true,
                            nzMaskClosable: false,
                            nzData: {
                                event: createdEvent,
                                isGuest: false,
                            },
                        })
                        .afterClose.subscribe(() => {
                            this.refresh();
                        });
                } else {
                    // User has access - open main live event component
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
                                event: createdEvent,
                                isGuest: false,
                            },
                        })
                        .afterClose.subscribe(() => {
                            this.router
                                .navigate(['.'], {
                                    relativeTo: this.activatedRoute,
                                    queryParams: {},
                                })
                                .then(() => {
                                    this.refresh();
                                });
                        });
                }
            },
            error: error => {
                if (error.statusCode === 409) {
                    this.modalService.error({
                        nzTitle: 'Error',
                        nzContent: error.message,
                    });
                }
            },
        });
    }

    onCancelEventModal(): void {
        this.modal?.close();
        this.selectedEventTypes = [];
        this.customEventType = '';
    }

    getEventStatusTagColor(status: EmergencyEventStatus): string {
        switch (status) {
            case EmergencyEventStatus.Active:
                return 'red';
            case EmergencyEventStatus.Ended:
                return 'green';
            case EmergencyEventStatus.Cancelled:
                return 'orange';
            default:
                return 'default';
        }
    }

    getEventStatusText(status: EmergencyEventStatus): string {
        switch (status) {
            case EmergencyEventStatus.Active:
                return 'Active';
            case EmergencyEventStatus.Ended:
                return 'Ended';
            case EmergencyEventStatus.Cancelled:
                return 'Cancelled';
            default:
                return 'Unknown';
        }
    }

    onDownloadClick(event: EmergencyEvent): void {
        this.downloadingEventId = event.id;
        const timezone = DateTimeHelper.getUserTimezone();
        this.service.downloadPdf(event.id, timezone).subscribe({
            next: blob => {
                SaveAsHelper.pdf(blob, `Event_${event.id}_${event.title}.pdf`);
                this.downloadingEventId = undefined;
            },
            error: () => {
                this.downloadingEventId = undefined;
            },
        });
    }

    private createEventFromTypes(eventTypes: string[]): EmergencyEvent {
        const event = new EmergencyEvent();
        event.accountId = this.accountId;
        event.eventType = eventTypes;
        event.title = `${eventTypes.join(', ')} Event`;
        event.description = this.eventDescription.trim() || '';
        event.status = EmergencyEventStatus.Active;
        event.startDate = new Date();
        event.eventCommanderId = this.authService.getUserId();
        const eventCommander = Object.assign(new User(), {
            id: this.authService.getUserId(),
            name: this.authService.getDisplayName(),
        });
        event.eventCommander = eventCommander;
        event.participants = [plainToClass(EmergencyEventParticipant, { userId: event.eventCommanderId, user: eventCommander })];
        return event;
    }
}
