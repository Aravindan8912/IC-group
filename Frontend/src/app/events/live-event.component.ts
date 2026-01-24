import { Component, OnInit, OnDestroy, HostListener, TemplateRef, ViewChild } from '@angular/core';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { MapService } from '../maps/map.service';
import { Map, MapSearch } from '../models/map';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { FileHelper } from '../utilities/file.helper';
import { MapTab } from '../models/types/map-tab.type';
import { MapTabManager } from './canvas/map-tab-manager';
import { ZoomInCommand, ZoomOutCommand, ResetZoomCommand } from './canvas/canvas-command';
import { PinDialogComponent } from './pin-dialog/pin-dialog.component';
import { PinDetailsComponent } from './pin-details/pin-details.component';
import { AddPinCommand } from './canvas/add-pin.command';
import { RosterService } from '../roster/roster.service';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { ParticipantInviteComponent } from './participant-invite.component';
import { EmergencyEvent, EmergencyEventParticipant, ParticipantPermissions, ReportFormUpdated } from '../models/event';
import { EmergencyEventSocketService, SocketMessage, ConnectionState, UserAccessRequest } from './emergency-event-socket.service';
import { ChatApiService } from './chat/chat-api.service';
import { AuthService } from '../auth/auth.service';
import { Subject, takeUntil, Observable } from 'rxjs';
import { EmergencyEventStatus } from '../models/types/event.type';
import { MapPin, PinType, PinTypeConfig, PIN_TYPES } from '../models/types/pin.type';
import { User } from '../models/user';
import { plainToClass } from 'class-transformer';
import { SertOrganizationChartService } from '../sert/sert-organization-chart.service';
import { SertOrganizationChart, SertOrganizationChartSearch } from '../models/sert-organization-chart';
import { SertOrganizationChartComponent } from '../sert/sert-organization-chart/sert-organization-chart.component';
import { Select, Store } from '@ngxs/store';
import { AccountState, AccountStateModel } from '../account/account.state';
import { DisplayTerms, defaultDisplayTerms } from '../models/types/display-terms.type';
import { AccountViewInfoComponent } from '../account/account-view-info.component';
import { InviteParticipantDialogComponent } from './invite-participant-dialog.component';
import { GoogleMapsService } from '../shared/services/google-maps.service';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { SertRoleService } from '../sert/sert-role.service';
import { SertRole, SertRoleSearch } from '../models/sert-role';
import { ChatComponent } from './chat/chat.component';
import { EventLogComponent } from './event-log.component';
import { Roles } from '../models/helpers/role.helper';
import { FillFormMenuComponent } from './fill-form-menu.component';
import { ChatState } from './chat/chat.state';

@Component({
    templateUrl: './live-event.component.html',
    styleUrls: ['./live-event.component.less'],
    providers: [EmergencyEventSocketService, ChatApiService],
})
export class LiveEventComponent implements OnInit, OnDestroy {
    event: EmergencyEvent = new EmergencyEvent();
    maps: Map[] = [];
    selectedMapId: number | null = null;

    activeTab: 'chat' | 'participants' = 'chat';
    chatUnreadCount = 0;

    @ViewChild('sertOrgModalFooterTemplate', { static: true }) sertOrgModalFooterTemplate!: TemplateRef<any>;
    @ViewChild(ChatComponent, { static: false }) chatComponent!: ChatComponent;
    @ViewChild(FillFormMenuComponent, { static: false }) fillFormMenuComponent!: FillFormMenuComponent;
    sertOrgCurrentModalRef: NzModalRef | null = null;
    currentSert: SertOrganizationChart | null = null;

    // Tab management using the MapTabManager
    mapTabManager: MapTabManager;

    // Online status tracking
    onlineParticipants = new Set<number>();
    participantTitles: { [participantId: number]: string } = {};
    sertRoles: SertRole[] = [];

    // Current user's participant ID
    currentParticipantId: number | null = null;
    currentParticipant: EmergencyEventParticipant | null = null;
    pendingAccessRequests: Array<UserAccessRequest> = [];
    @ViewChild('accessRequestModal', { static: true }) accessRequestModal!: TemplateRef<any>;

    // Guest user context
    isGuest = false;

    // Pin toolbox state
    showPinToolbox = true;
    selectedPinType: PinType | null = null;

    // Fullscreen state
    isFullscreen = false;

    // Store bound event handlers to allow proper cleanup
    private boundPinCreateHandler = this.handlePinCreate.bind(this);
    private boundPinClickedHandler = this.handlePinClicked.bind(this);
    private boundPinDblClickedHandler = this.handlePinDblClicked.bind(this);
    private boundPinPositionHandler = this.handlePositionUpdated.bind(this);
    private boundPinUpdatedHandler = this.handlePinUpdated.bind(this);
    private boundPinDeletedHandler = this.handlePinDeleted.bind(this);
    private boundFullscreenChangeHandler = this.handleFullscreenChange.bind(this);
    private boundThreadEnteredHandler = this.handleThreadEntered.bind(this);
    private boundThreadExitedHandler = this.handleThreadExited.bind(this);
    private boundVisibilityChangeHandler = this.handleVisibilityChange.bind(this);

    @Select(AccountState) accountStateModel$!: Observable<AccountStateModel>;
    displayTerms: DisplayTerms = defaultDisplayTerms;

    private readonly destroy$ = new Subject<void>();
    connectionStatus$ = this.socketService.connectionState$;
    currentConnectionStatus: ConnectionState = { status: 'disconnected' };

    get connectionStatusMessage(): string {
        switch (this.currentConnectionStatus.status) {
            case 'connecting':
                return 'Connecting to event...';
            case 'connected':
                return 'Connected';
            case 'disconnected':
                return 'Disconnected - Attempting to reconnect...';
            case 'error':
                return `Connection Error: ${this.currentConnectionStatus.error || 'Unknown error'}`;
            default:
                return 'Unknown connection status';
        }
    }

    get showConnectionOverlay(): boolean {
        return this.currentConnectionStatus.status !== 'connected';
    }

    get mapTabs(): MapTab[] {
        return this.mapTabManager.getTabs();
    }

    get isEventInitiator(): boolean {
        return this.event.eventCommanderId === this.authService.getUserId();
    }

    get isEventCommander(): boolean {
        // Guest users are never event commanders
        if (this.isGuest) {
            return false;
        }
        return (
            this.authService.isImpersonating() ||
            this.authService.getRoleId() === Roles.Principal ||
            this.event.eventCommanderId === this.authService.getUserId()
        );
    }

    get canCreateUpdateCharts(): boolean {
        return (
            this.isEventCommander ||
            (this.currentParticipant !== null && this.currentParticipant.permissions.canCreateUpdateCharts === true)
        );
    }

    get canCreateUpdateForms(): boolean {
        return (
            this.isEventCommander || (this.currentParticipant !== null && this.currentParticipant.permissions.canCreateUpdateForms === true)
        );
    }

    get canAddRemoveParticipants(): boolean {
        return (
            this.isEventCommander ||
            (this.currentParticipant !== null && this.currentParticipant.permissions.canAddRemoveParticipants === true)
        );
    }

    get activeParticipants(): EmergencyEventParticipant[] {
        return this.event.participants.filter(p => p.isActive !== false);
    }

    get sertOrgChartShowActiveOnly(): boolean {
        return this.currentSert?.showActive === true ? true : false;
    }

    get allPinTypes(): PinTypeConfig[] {
        return PIN_TYPES;
    }

    constructor(
        private modal: NzModalRef,
        private mapService: MapService,
        private modalService: NzModalService,
        private rosterService: RosterService,
        private socketService: EmergencyEventSocketService,
        private authService: AuthService,
        private sertRoleService: SertRoleService,
        private sertOrgChartService: SertOrganizationChartService,
        private googleMapService: GoogleMapsService,
        private store: Store,
        private chatApiService: ChatApiService
    ) {
        // Initialize the map tab manager
        this.mapTabManager = new MapTabManager(this.store);

        // Get modal data and initialize event
        const data = this.modal.getConfig().nzData || {};
        this.event = data.event;
        this.isGuest = data.isGuest || false;

        // If guest user, use the provided participantId
        if (this.isGuest && data.participantId) {
            this.currentParticipantId = data.participantId;
        }

        // For regular users, find their participant record
        if (!this.isGuest) {
            const currentUserId = this.authService.getUserId();
            this.currentParticipant = this.findCurrentUserParticipant(currentUserId);
            this.currentParticipantId = this.currentParticipant?.id || null;
        }
    }

    ngOnInit(): void {
        this.accountStateModel$.subscribe((state: AccountStateModel) => {
            this.displayTerms = state.displayTerms;
        });

        // Subscribe to chat unread count
        this.store
            .select(ChatState.getUnreadCount)
            .pipe(takeUntil(this.destroy$))
            .subscribe(count => {
                this.chatUnreadCount = count;
            });

        this.loadMaps();

        // Set up event listeners for pin creation, pin clicks, and pin deletion
        document.addEventListener('pin-create', this.boundPinCreateHandler);
        document.addEventListener('pin-clicked', this.boundPinClickedHandler);
        document.addEventListener('pin-dblclicked', this.boundPinDblClickedHandler);
        document.addEventListener('pin-position-updated', this.boundPinPositionHandler);
        document.addEventListener('pin-updated', this.boundPinUpdatedHandler);
        document.addEventListener('pin-deleted', this.boundPinDeletedHandler);
        document.addEventListener('thread-entered', this.boundThreadEnteredHandler);
        document.addEventListener('thread-exited', this.boundThreadExitedHandler);

        // Set up fullscreen change listener to sync state
        document.addEventListener('fullscreenchange', this.boundFullscreenChangeHandler);
        document.addEventListener('webkitfullscreenchange', this.boundFullscreenChangeHandler); // Safari
        document.addEventListener('mozfullscreenchange', this.boundFullscreenChangeHandler); // Firefox
        document.addEventListener('MSFullscreenChange', this.boundFullscreenChangeHandler); // IE/Edge

        // Set up visibility change listener to handle tab activation
        document.addEventListener('visibilitychange', this.boundVisibilityChangeHandler);

        // Subscribe to connection status changes
        this.connectionStatus$.pipe(takeUntil(this.destroy$)).subscribe(status => {
            console.log('Connection status changed:', status);
            this.currentConnectionStatus = status;

            // Send participant joined message after connection is established
            if (status.status === 'connected' && this.currentParticipantId) {
                this.socketService.participantJoined(this.currentParticipantId);
            }
        });

        const tableSearchSR = new NzTableSearch<SertRoleSearch>(new SertRoleSearch(), 'name');
        tableSearchSR.search.accountId = this.event.accountId;
        this.sertRoleService.getAllAtOnce(tableSearchSR).subscribe((tdSertRoles: NzTableData<SertRole>) => {
            this.sertRoles = tdSertRoles.data || [];
            this.openSertOrgChartModal(false); // Open without modal for initial load
        });
    }

    /**
     * Manual reconnection handler for Join Again button
     */
    manualReconnect(): void {
        console.log('Manual reconnect triggered by user');
        this.socketService.forceReconnect();
    }

    ngOnDestroy(): void {
        // Remove event listeners
        document.removeEventListener('pin-create', this.boundPinCreateHandler);
        document.removeEventListener('pin-clicked', this.boundPinClickedHandler);
        document.removeEventListener('pin-dblclicked', this.boundPinDblClickedHandler);
        document.removeEventListener('pin-position-updated', this.boundPinPositionHandler);
        document.removeEventListener('pin-updated', this.boundPinUpdatedHandler);
        document.removeEventListener('pin-deleted', this.boundPinDeletedHandler);
        document.removeEventListener('thread-entered', this.boundThreadEnteredHandler);
        document.removeEventListener('thread-exited', this.boundThreadExitedHandler);

        if (this.isFullscreen === true) {
            this.toggleFullscreen();
        }
        // Remove fullscreen event listeners
        document.removeEventListener('fullscreenchange', this.boundFullscreenChangeHandler);
        document.removeEventListener('webkitfullscreenchange', this.boundFullscreenChangeHandler); // Safari
        document.removeEventListener('mozfullscreenchange', this.boundFullscreenChangeHandler); // Firefox
        document.removeEventListener('MSFullscreenChange', this.boundFullscreenChangeHandler); // IE/Edge

        // Remove visibility change listener
        document.removeEventListener('visibilitychange', this.boundVisibilityChangeHandler);

        // Clean up socket connection
        this.socketService.disconnect();

        // Clean up resources through the manager
        this.mapTabManager.dispose();

        // Complete destroy subject
        this.destroy$.next();
        this.destroy$.complete();
    }

    /**
     * Load available maps for this account
     */
    loadMaps(): void {
        if (this.event.accountId) {
            const tableSearch = new NzTableSearch<MapSearch>(new MapSearch(), 'name');
            tableSearch.search.accountId = this.event.accountId;
            this.mapService.getAllAtOnce(tableSearch).subscribe(response => {
                this.maps = response.data || [];
                this.event.mapTabs.forEach(tab => {
                    this.addMapTab(tab, false);
                });
                this.event.participants.forEach(participant => {
                    this.participantHasJoined(participant);
                });
                this.setupSocketConnection();
            });
        }
    }

    /**
     * Set up WebSocket connection and message handlers
     */
    setupSocketConnection(): void {
        // Connect to socket if we have an event ID and participant ID
        if (this.event.id && this.currentParticipantId) {
            this.socketService.connect(this.event.id, this.currentParticipantId);

            if (this.currentParticipantId) {
                this.onlineParticipants.add(this.currentParticipantId);
            }

            // Subscribe to all messages and handle based on type
            this.socketService.messages$.pipe(takeUntil(this.destroy$)).subscribe(message => {
                if (message.participantId !== this.currentParticipantId || message.type === 'error') {
                    this.handleSocketMessage(message);
                } else if (message.type === 'reconnection-full-data') {
                    // Handle reconnection data even for current user to get initial state
                    this.handleSocketMessage(message);
                }
            });
        }
    }

    /**
     * Find the current user's participant
     */
    private findCurrentUserParticipant(currentUserId: number): EmergencyEventParticipant | null {
        const participant = this.event.participants.find(p => p.userId === currentUserId && p.isActive !== false);
        return participant || null;
    }

    /**
     * Handle incoming socket messages based on type
     */
    private handleSocketMessage(message: SocketMessage): void {
        let errorMessage = '';
        switch (message.type) {
            case 'map-tab-added':
                this.addMapTab(message.data as MapTab, false);
                break;
            case 'map-tab-removed':
                this.removeMapTab(message.data as { mapId: number }, false);
                break;
            case 'participant-added':
            case 'participant-joined':
                this.participantHasJoined(plainToClass(EmergencyEventParticipant, message.data));
                break;
            case 'participant-removed':
                this.removeParticipant((message.data as { participantId: number }).participantId, false);
                break;
            case 'participant-permissions-updated':
                this.updateParticipantPermissions(message.data as { participantId: number; permissions: ParticipantPermissions }, false);
                break;
            case 'participant-online':
                this.setParticipantOnlineStatus((message.data as { participantId: number }).participantId, true);
                break;
            case 'participant-offline':
                this.setParticipantOnlineStatus((message.data as { participantId: number }).participantId, false);
                break;
            case 'access-request':
                this.handleAccessRequest(message);
                break;
            case 'reconnection-full-data':
                this.handleReconnectionFullData(message.data as { event: EmergencyEvent; onlineParticipants: number[] });
                break;
            case 'pin-added':
                this.addPinFromRemote(message.data as { mapId: number; pin: MapPin });
                break;
            case 'pin-updated':
                // Handle pin updates if needed
                this.updatePinRemote(message.data as { mapId: number; pin: MapPin });
                break;
            case 'pin-removed':
                this.removePinFromRemote(message.data as { mapId: number; pinId: string });
                break;
            case 'sert-organization-chart-updated':
                this.sertOrgChartUpdated(message.data as SertOrganizationChart, false);
                break;
            case 'sert-chart-update':
                this.handleSertChartUpdate(message.data as { type: string; data: any });
                break;
            case 'form-updated':
                this.handleReportUpdated(message.data as ReportFormUpdated, false);
                break;
            case 'event-ended':
                this.modalService.info({
                    nzTitle: 'Event Ended',
                    nzContent: 'This event has been ended by another user.',
                    nzOnOk: () => this.endEvent(message.data as { endDate: Date }, false),
                });
                break;
            case 'event-cancelled':
                this.modalService.warning({
                    nzTitle: 'Event Cancelled',
                    nzContent: 'This event has been cancelled by another user.',
                    nzOnOk: () => this.closeDialog(),
                });
                break;
            case 'error':
                errorMessage = (message.data as { message: string }).message || 'Unknown error occurred';
                this.modalService.warning({
                    nzTitle: 'Error',
                    nzContent: `${errorMessage}`,
                });
                break;
        }
    }

    /**
     * Add a map to the tabs
     * @param mapTab Optional MapTab to add, if provided it will be used instead of selectedMapId
     * @param sendToServer Whether to send the addition to the server (default: true)
     */
    addMapTab(mapTab?: MapTab, sendToServer = true): void {
        if (mapTab) {
            // Adding from remote server - use provided mapTab
            this.selectedMapId = mapTab.mapId;
        }

        // Adding from user action - use selectedMapId
        if (!this.selectedMapId) return;

        const selectedMap = this.maps.find(m => m.id === this.selectedMapId);
        if (!selectedMap || !selectedMap.file) return;

        // Use the file extension to determine content type
        const fileExtension = FileHelper.getExtensionFromUrl(selectedMap.file);

        // Get the file URL from the service
        this.mapService.getMapFile({ path: selectedMap.file }).subscribe(result => {
            // Add the tab using our manager
            this.mapTabManager.addTab(selectedMap, result.path, fileExtension);

            const pinManager = this.mapTabManager.getPinManager();
            mapTab?.pins.forEach(pin => {
                // Add existing pins to the pin manager
                pinManager.addPinFromRemote(selectedMap.id, pin);
            });

            // Get the newly added tab and send socket message
            const newTab = this.mapTabs.find(tab => tab.mapId === selectedMap.id);
            if (newTab && sendToServer) {
                this.socketService.addMapTab(newTab);
            }

            // Reset selected map ID
            this.selectedMapId = null;
        });
    }

    /**
     * Activate a specific tab
     * @param index Index of the tab to activate
     */
    activateTab(index: number): void {
        this.mapTabManager.activateTab(index);
    }

    /**
     * Remove map tab
     * @param mapTab MapTab to remove
     * @param sendToServer Whether to send the removal to the server (default: true)
     */
    removeMapTab(mapTab: { mapId: number }, sendToServer = true): void {
        if (sendToServer) {
            this.socketService.removeMapTab(mapTab.mapId);
        }

        const tabIndex = this.mapTabs.findIndex(tab => tab.mapId === mapTab.mapId);
        if (tabIndex >= 0) {
            this.mapTabManager.removeTab(tabIndex);
            this.event.mapTabs = this.mapTabManager.getTabs();
        }
    }

    /**
     * End event (with optional socket sending)
     * @param event Optional event object with endDate
     * @param sendToServer Whether to send the end event to the server (default: true)
     */
    endEvent(event?: { endDate: Date }, sendToServer = true): void {
        this.event.status = EmergencyEventStatus.Ended;
        this.event.endDate = event?.endDate || new Date();
        if (sendToServer) {
            this.socketService.endEvent();
        }
        this.mapTabManager.dispose();
        this.modal.destroy({ action: 'ended', event: this.event });
    }

    closeDialog(): void {
        this.modal.destroy({ action: 'close', event: this.event });
    }

    toggleFullscreen(): void {
        if (!this.isFullscreen) {
            // Enter fullscreen mode
            this.enterFullscreen();
        } else {
            // Exit fullscreen mode
            this.exitFullscreen();
        }
    }

    private async enterFullscreen(): Promise<void> {
        try {
            const documentElement = document.documentElement as HTMLElement & {
                webkitRequestFullscreen?: () => Promise<void>;
                mozRequestFullScreen?: () => Promise<void>;
                msRequestFullscreen?: () => Promise<void>;
            };

            if (documentElement.requestFullscreen) {
                await documentElement.requestFullscreen();
            } else if (documentElement.webkitRequestFullscreen) {
                // Safari support
                await documentElement.webkitRequestFullscreen();
            } else if (documentElement.mozRequestFullScreen) {
                // Firefox support
                await documentElement.mozRequestFullScreen();
            } else if (documentElement.msRequestFullscreen) {
                // IE/Edge support
                await documentElement.msRequestFullscreen();
            }
            this.isFullscreen = true;
        } catch (error) {
            console.error('Error entering fullscreen:', error);
        }
    }

    private async exitFullscreen(): Promise<void> {
        try {
            const doc = document as Document & {
                webkitExitFullscreen?: () => Promise<void>;
                mozCancelFullScreen?: () => Promise<void>;
                msExitFullscreen?: () => Promise<void>;
            };

            if (doc.exitFullscreen) {
                await doc.exitFullscreen();
            } else if (doc.webkitExitFullscreen) {
                // Safari support
                await doc.webkitExitFullscreen();
            } else if (doc.mozCancelFullScreen) {
                // Firefox support
                await doc.mozCancelFullScreen();
            } else if (doc.msExitFullscreen) {
                // IE/Edge support
                await doc.msExitFullscreen();
            }
            this.isFullscreen = false;
        } catch (error) {
            console.error('Error exiting fullscreen:', error);
        }
    }

    private handleFullscreenChange(): void {
        // Update state based on actual fullscreen status
        const doc = document as Document & {
            webkitFullscreenElement?: Element | null;
            mozFullScreenElement?: Element | null;
            msFullscreenElement?: Element | null;
        };

        const isCurrentlyFullscreen = !!(
            doc.fullscreenElement ||
            doc.webkitFullscreenElement ||
            doc.mozFullScreenElement ||
            doc.msFullscreenElement
        );

        this.isFullscreen = isCurrentlyFullscreen;
    }

    /**
     * Handle visibility change (when user switches tabs)
     * Automatically reconnect if connection was lost while tab was inactive
     */
    private handleVisibilityChange(): void {
        if (document.hidden) {
            // Tab became inactive - nothing to do here
            console.log('Tab became inactive');
            return;
        }

        // Tab became active again - check connection status
        console.log('Tab became active, checking connection status');

        // Check if connection is disconnected or in error state
        if (this.currentConnectionStatus.status === 'disconnected' || this.currentConnectionStatus.status === 'error') {
            console.log('Connection lost while tab was inactive, attempting to reconnect...');
            this.socketService.forceReconnect();
        } else if (this.currentConnectionStatus.status === 'connected') {
            // Connection is active, verify it's healthy by checking the connection info
            const connectionInfo = this.socketService.getConnectionInfo();
            console.log('Connection info:', connectionInfo);

            // If we have queued messages or are in reconnecting state, force reconnect
            if (connectionInfo.queuedMessages > 0) {
                console.log('Found queued messages, forcing reconnect to flush queue');
                this.socketService.forceReconnect();
            }
        }
    }

    openSchoolInfo(): void {
        const modalSchoolInfoRef: NzModalRef = this.modalService.create({
            nzTitle: 'School Information',
            nzContent: AccountViewInfoComponent,
            nzData: {
                accountId: this.event.accountId,
            },
            nzFooter: [{ label: 'Close', onClick: () => modalSchoolInfoRef.close() }],
        });
    }

    openGoogleMap(): void {
        const mapUrl = this.googleMapService.createMapsLink(this.event.account.addresses[0].fullAddress);
        window.open(mapUrl, '_blank');
    }

    openInviteParticipantDialog(): void {
        const modalRef: NzModalRef = this.modalService.create({
            nzTitle: `Emergency Event Invitation - ${this.event.title} (School: ${this.event.account?.name || ''})`,
            nzContent: InviteParticipantDialogComponent,
            nzWidth: '80%',
            nzData: {
                eventId: this.event.id,
                eventTitle: this.event.title,
                accountName: this.event.account?.name || '',
            },
            nzFooter: [{ label: 'Close', onClick: () => modalRef.close() }],
        });
    }

    /**
     * Handle window resize
     */
    @HostListener('window:resize')
    onWindowResize(): void {
        // Resize all canvases to ensure proper sizing when tabs are switched
        this.mapTabManager.resizeAllCanvases();
    }

    /**
     * Get the currently active map tab
     */
    getActiveMapTab(): MapTab | undefined {
        return this.mapTabs.find(tab => tab.active);
    }

    /**
     * Zoom in on the active tab
     */
    zoomIn(): void {
        const activeTab = this.getActiveMapTab();
        if (activeTab) {
            const command = new ZoomInCommand(activeTab);
            command.execute();
        }
    }

    /**
     * Zoom out on the active tab
     */
    zoomOut(): void {
        const activeTab = this.getActiveMapTab();
        if (activeTab) {
            const command = new ZoomOutCommand(activeTab);
            command.execute();
        }
    }

    /**
     * Reset zoom on the active tab
     */
    resetZoom(): void {
        const activeTab = this.getActiveMapTab();
        if (activeTab) {
            const command = new ResetZoomCommand(activeTab);
            command.execute();
        }
    }

    /**
     * Toggle pin toolbox visibility
     */
    togglePinToolbox(): void {
        this.showPinToolbox = !this.showPinToolbox;
        if (this.showPinToolbox === false) {
            // Clear selection when closing toolbox
            this.deselectPinType();
        }
    }

    /**
     * Select a pin type from the toolbox
     * @param pinType The selected pin type
     */
    selectPinType(pinType: PinType): void {
        this.selectedPinType = pinType;
        // Enable pin mode for all active tabs
        this.mapTabs.forEach(tab => {
            if (tab.active) {
                this.mapTabManager.togglePinMode(tab, true);
            }
        });
    }

    /**
     * Deselect the current pin type
     */
    deselectPinType(): void {
        this.selectedPinType = null;
        this.mapTabs.forEach(tab => {
            this.mapTabManager.togglePinMode(tab, false);
        });
    }

    /**
     * Get the first letter of a pin type label
     * @param label Pin type label
     * @returns First letter in uppercase
     */
    getPinTypeInitial(label: string): string {
        return label.charAt(0).toUpperCase();
    }

    /**
     * Get the display name for a pin type
     * @param pinType The pin type
     * @returns The display name of the pin type
     */
    getPinTypeName(pinType: PinType): string {
        const pinConfig = PIN_TYPES.find(p => p.type === pinType);
        return pinConfig ? pinConfig.label : pinType;
    }

    /**
     * Open user search modal
     */
    openUserSearchModal(): void {
        const modalRef = this.modalService.create({
            nzTitle: 'Invite Participants',
            nzContent: ParticipantInviteComponent,
            nzWidth: '500px',
            nzFooter: null,
            nzMaskClosable: true,
            nzData: {
                accountId: this.event.accountId,
                eventId: this.event.id,
            },
        });

        // Subscribe to user selection event
        const componentInstance = modalRef.getContentComponent();
        if (componentInstance) {
            componentInstance.userSelected.subscribe((user: User) => {
                this.addParticipant(user, true);
            });
        }
    }

    /**
     * Remove a user from the event
     * called by the ui
     */
    removeParticipantFromEvent(participantId: number): void {
        // Find participant by id
        const participant = this.event.participants.find(p => p.id === participantId);
        if (participant) {
            this.removeParticipant(participant.id, true);
        }
    }

    /**
     * Updates the permissions of a participant in the event
     * and optionally sends the update to the server.
     * @param data Data containing participantId and permissions to update
     * @param sendToServer Whether to send the update to the server (default: true)
     */
    updateParticipantPermissions(data: { participantId: number; permissions: ParticipantPermissions }, sendToServer = true): void {
        // Find participant by id
        const participant = this.event.participants.find(p => p.id === data.participantId);
        if (participant) {
            participant.permissions = data.permissions;
            if (sendToServer) {
                this.socketService.updateParticipantPermissions(data.participantId, data.permissions);
            }
        }
    }

    /**
     * Add participant action (with optional socket sending)
     * Handles both internal users (userId not null) and guest users (userId null, isGuest true)
     */
    private addParticipant(user: User, sendToServer = true): void {
        // Find existing participant (active or inactive)
        const participant = this.event.participants.find(p => p.userId === user.id);

        if (participant && participant.isActive !== false) {
            // Participant already exists and is active - nothing to do
            return;
        }

        if (participant && participant.isActive === false) {
            // Reactivate existing inactive participant
            participant.isActive = true;
            if (sendToServer) {
                this.socketService.addParticipant(user);
            }
            return;
        }

        // No existing participant found - add new one if sending to server
        if (sendToServer) {
            const newParticipant = plainToClass(EmergencyEventParticipant, {
                eventId: this.event.id,
                userId: user.id,
                user: user,
                isActive: true,
                isGuest: false, // This method is for internal users
                permissions: {
                    canAddRemoveParticipants: false,
                    canCreateUpdateForms: false,
                    canCreateUpdateCharts: true,
                },
            });
            // Double-check to ensure no duplicates (defensive programming)
            if (this.event.participants.findIndex(p => p.userId === user.id) === -1) {
                this.event.participants.push(newParticipant);
            }
            this.socketService.addParticipant(user);
        }
    }

    /**
     * Adds a participant to the event or updates an existing participant.
     *
     * If a participant with matching ID or userId already exists:
     * - If the existing participant has no ID but matching userId, replaces the entire participant object
     * - If the participant ID differs from existing but userId matches, replaces the entire participant object
     * - Otherwise, reactivates the participant and updates their permissions and joinedAt timestamp
     *
     * If no matching participant exists, adds the participant as new.
     * @param participant Participant that has joined the event
     */
    private participantHasJoined(participant: EmergencyEventParticipant): void {
        // For guest participants (userId is null), only match by id
        // For regular participants, match by id OR userId (excluding null values)
        const existingParticipantIndex = this.event.participants.findIndex(p => {
            if (p.id === participant.id) {
                return true; // Match by participant ID
            }
            // Only match by userId if both participants have non-null userIds
            if (p.userId !== null && participant.userId !== null && p.userId === participant.userId) {
                return true;
            }
            return false;
        });

        if (existingParticipantIndex !== -1) {
            const existingParticipant = this.event.participants[existingParticipantIndex];

            // Replace the entire participant object if:
            // 1. Existing participant has no ID but matching userId (non-null)
            // 2. Existing participant has different ID but same userId (non-null) (ID has changed)
            if (
                (!existingParticipant.id && existingParticipant.userId !== null && existingParticipant.userId === participant.userId) ||
                (existingParticipant.id &&
                    existingParticipant.id !== participant.id &&
                    existingParticipant.userId !== null &&
                    existingParticipant.userId === participant.userId)
            ) {
                // Replace the entire participant object with the new participant object
                this.event.participants[existingParticipantIndex] = participant;
            } else {
                // Update existing participant data and reactivate
                existingParticipant.isActive = true;
                existingParticipant.permissions = participant.permissions;
                existingParticipant.joinedAt = participant.joinedAt;

                // Update guest name if it has changed (for guest participants)
                if (existingParticipant.isGuest && participant.guestName && existingParticipant.guestName !== participant.guestName) {
                    existingParticipant.guestName = participant.guestName;
                }
            }
        } else {
            // Add new participant
            this.event.participants.push(participant);
        }
    }

    /**
     * Remove participant action (with optional socket sending)
     */
    private removeParticipant(participantId: number, sendToServer = true): void {
        // Find participant and set isActive to false (soft delete)
        const participant = this.event.participants.find(p => p.id === participantId);
        if (participant) {
            participant.isActive = false;
        }
        // Remove from online participants when they're removed from event
        this.setParticipantOnlineStatus(participantId, false);
        if (sendToServer) {
            this.socketService.removeParticipant(participantId);
        } else if (participantId === this.currentParticipantId) {
            // If the user removed is current user, close the modal
            this.modalService.warning({
                nzTitle: 'Event Closed',
                nzContent: 'You have been removed from this event.',
                nzOnOk: () => this.closeDialog(),
            });
        }
    }

    /**
     * Set participant online/offline status
     */
    private setParticipantOnlineStatus(participantId: number, isOnline: boolean): void {
        if (isOnline) {
            this.onlineParticipants.add(participantId);
        } else {
            this.onlineParticipants.delete(participantId);
        }
    }

    /**
     * Check if a participant is online
     */
    isParticipantOnline(participantId: number): boolean {
        return this.onlineParticipants.has(participantId);
    }

    /**
     * Handle pin creation event
     */
    private handlePinCreate(event: Event): void {
        const customEvent = event as CustomEvent;
        const { x, y, mapId } = customEvent.detail;

        // Find the tab for this map
        const tab = this.mapTabs.find(t => t.mapId === mapId);
        if (!tab) return;

        // Check if we have a selected pin type from toolbox
        if (this.selectedPinType) {
            // Create pin directly with selected type
            const command = new AddPinCommand(
                tab,
                this.mapTabManager.getPinManager(),
                x,
                y,
                this.selectedPinType,
                '', // Default empty comments
                this.currentParticipantId || 0
            );
            const pin = command.execute();

            // Send socket message for pin addition
            if (pin) {
                this.socketService.addPin(mapId, pin);

                // Open pin details dialog on double-click
                this.modalService.create({
                    nzTitle: 'Pin Details',
                    nzContent: PinDetailsComponent,
                    nzFooter: null,
                    nzWidth: '60%',
                    nzClosable: false,
                    nzData: {
                        eventId: this.event.id,
                        pinId: pin.id,
                        mapId,
                        comments: '',
                        type: pin.pinType,
                        photoUrls: [],
                        pinManager: this.mapTabManager.getPinManager(),
                        chatApiService: this.chatApiService,
                    },
                });
            }

            // Deselect pin type after placement
            this.deselectPinType();

            // Keep pin mode active for continuous placement
            return;
        }

        // Fallback to dialog if no pin type selected (backward compatibility)
        const modalRef = this.modalService.create({
            nzTitle: 'Add Pin',
            nzContent: PinDialogComponent,
            nzFooter: null,
            nzClosable: false,
            nzMaskClosable: false,
            nzData: {
                x,
                y,
                mapId,
                availablePinTypes: this.allPinTypes,
            },
        });

        // Handle dialog result
        modalRef.afterClose.subscribe(result => {
            if (result && result.action === 'add') {
                const { x, y, mapId, pinType, comments } = result.pin;

                // Create and execute add pin command
                const command = new AddPinCommand(
                    tab,
                    this.mapTabManager.getPinManager(),
                    x,
                    y,
                    pinType,
                    comments,
                    this.currentParticipantId || 0
                );
                const pin = command.execute();

                // Send socket message for pin addition
                if (pin) {
                    this.socketService.addPin(mapId, pin);
                }
            }

            // Exit pin mode after dialog closes
            this.deselectPinType();
        });
    }

    /**
     * Handle pin clicked event (single click)
     */
    private handlePinClicked(event: Event): void {
        const customEvent = event as CustomEvent;
        const { pinId } = customEvent.detail;

        // Switch to chat tab if not already active
        this.activeTab = 'chat';

        // Filter messages by pin reference ID and handle thread navigation
        this.filterChatMessagesByPinId(pinId);
    }

    /**
     * Filter chat messages by pin ID and handle thread navigation
     */
    private filterChatMessagesByPinId(pinId: string): void {
        if (!this.chatComponent) return;

        // Wait for the next tick to ensure the chat component is rendered after tab switch
        setTimeout(() => {
            this.chatComponent.filterMessagesByReference(pinId);
        }, 100);
    }

    /**
     * Handle pin double-clicked event
     */
    private handlePinDblClicked(event: Event): void {
        const customEvent = event as CustomEvent;
        const { pinId, mapId, comments, type, photoUrls } = customEvent.detail;

        // Open pin details dialog on double-click
        this.modalService.create({
            nzTitle: 'Pin Details',
            nzContent: PinDetailsComponent,
            nzFooter: null,
            nzWidth: '60%',
            nzClosable: false,
            nzData: {
                eventId: this.event.id,
                pinId,
                mapId,
                comments,
                type,
                photoUrls,
                pinManager: this.mapTabManager.getPinManager(),
                chatApiService: this.chatApiService,
            },
        });
    }

    private handlePositionUpdated(event: Event): void {
        const customEvent = event as CustomEvent;
        const { mapId, pin } = customEvent.detail;
        this.socketService.updatePin(mapId, pin);

        // Find the tab for this map
        const tab = this.mapTabs.find(t => t.mapId === mapId);
        if (!tab) return;

        this.mapTabManager.getPinManager().renderPins(tab);
    }

    /**
     * Handle pin updated event
     */
    private handlePinUpdated(event: Event): void {
        const customEvent = event as CustomEvent;
        const { mapId, pin } = customEvent.detail;

        // Send socket message for pin update
        this.socketService.updatePin(mapId, pin);
    }

    /**
     * Handle pin deleted event
     */
    private handlePinDeleted(event: Event): void {
        const customEvent = event as CustomEvent;
        const { mapId, pinId } = customEvent.detail;

        // Send socket message for pin deletion and re-render
        this.socketService.removePin(mapId, pinId);
        if (this.isEventInitiator && this.chatComponent) {
            this.chatComponent.deleteMessagesByReference(pinId);
        }

        // Find the tab for this map
        const tab = this.mapTabs.find(t => t.mapId === mapId);
        if (!tab) return;

        // Re-render pins on the canvas to reflect the deletion
        this.mapTabManager.getPinManager().renderPins(tab);
    }

    /**
     * Handle pin added from remote
     * @param data Data containing mapId and pin details
     */
    private addPinFromRemote(data: { mapId: number; pin: MapPin }): void {
        const { mapId, pin } = data;
        const tab = this.mapTabs.find(t => t.mapId === mapId);
        if (!tab) return;
        this.mapTabManager.getPinManager().addPinFromRemote(mapId, pin);
        this.mapTabManager.getPinManager().renderPins(tab);
    }

    /**
     * Handle pin removed from remote
     * @param data Data containing mapId and pinId
     */
    private removePinFromRemote(data: { mapId: number; pinId: string }): void {
        const { mapId, pinId } = data;
        const tab = this.mapTabs.find(t => t.mapId === mapId);
        if (!tab) return;
        this.mapTabManager.getPinManager().removePin(mapId, pinId);
        this.mapTabManager.getPinManager().renderPins(tab);
    }

    /*
     * Handle pin update from remote
     * @param data Data containing mapId and updated pin details
     */
    private updatePinRemote(data: { mapId: number; pin: MapPin }): void {
        const { mapId, pin } = data;
        const tab = this.mapTabs.find(t => t.mapId === mapId);
        if (!tab) return;
        this.mapTabManager.getPinManager().updatePinRemote(pin);
        this.mapTabManager.getPinManager().renderPins(tab);
    }

    /**
     * Handle reconnection full data from server
     * @param data Full event data with participants and map tabs
     */
    private handleReconnectionFullData(data: { event: EmergencyEvent; onlineParticipants: number[] }): void {
        // Update event data
        this.event.participants = (data.event.participants || []).map(p => plainToClass(EmergencyEventParticipant, p));
        this.event.mapTabs = data.event.mapTabs || [];

        // Update online participants (now using participantId)
        this.onlineParticipants.clear();
        data.onlineParticipants.forEach(participantId => {
            this.onlineParticipants.add(participantId);
        });

        // Update current user's participant ID (only for non-guest users)
        if (!this.isGuest) {
            const currentUserId = this.authService.getUserId();
            this.currentParticipant = this.findCurrentUserParticipant(currentUserId);
            this.currentParticipantId = this.currentParticipant?.id || null;
        }

        // Sync map tabs - add missing tabs and remove extra tabs
        const currentTabMapIds = this.mapTabs.map(tab => tab.mapId);
        const serverTabMapIds = this.event.mapTabs.map(tab => tab.mapId);

        // Remove tabs that are no longer on the server
        currentTabMapIds.forEach(mapId => {
            if (!serverTabMapIds.includes(mapId)) {
                this.removeMapTab({ mapId }, false);
            }
        });

        // Add new tabs from the server and update pins for existing tabs
        this.event.mapTabs.forEach(serverTab => {
            const existingTab = this.mapTabs.find(tab => tab.mapId === serverTab.mapId);
            if (!existingTab) {
                // Add new tab
                this.addMapTab(serverTab, false);
            } else {
                // Update pins for existing tab
                this.syncTabPins(existingTab, serverTab);
            }
        });
    }

    /**
     * Synchronize pins between current tab and server tab data
     */
    private syncTabPins(currentTab: MapTab, serverTab: MapTab): void {
        const pinManager = this.mapTabManager.getPinManager();
        const currentPinIds = currentTab.pins?.map(pin => pin.id) || [];
        const serverPinIds = serverTab.pins?.map(pin => pin.id) || [];

        // Remove pins that are no longer on the server
        currentPinIds.forEach(pinId => {
            if (!serverPinIds.includes(pinId)) {
                pinManager.removePin(currentTab.mapId, pinId);
            }
        });

        // Add or update pins from the server
        serverTab.pins?.forEach(serverPin => {
            const existingPin = currentTab.pins?.find(pin => pin.id === serverPin.id);
            if (!existingPin) {
                // Add new pin
                pinManager.addPinFromRemote(currentTab.mapId, serverPin);
            } else {
                // Update existing pin
                pinManager.updatePinRemote(serverPin);
            }
        });

        // Update current tab's pin data
        currentTab.pins = serverTab.pins || [];

        // Re-render pins
        pinManager.renderPins(currentTab);
    }

    /**
     * Open SERT Organization Chart modal
     */
    openSertOrgChartModal(openModal = true): void {
        // Find or create organization chart for this event
        const tableSearch = new NzTableSearch<SertOrganizationChartSearch>(new SertOrganizationChartSearch(), 'createdDate');
        tableSearch.search.accountId = this.event.accountId;
        tableSearch.search.contextId = this.event.id;

        this.sertOrgChartService.getAllAtOnce(tableSearch).subscribe(response => {
            let sert: SertOrganizationChart | null = null;

            if (response.data && response.data.length > 0) {
                // Use existing organization chart
                sert = response.data[response.data.length - 1];
                this.currentSert = sert;
                if (openModal) {
                    this.openSertOrgChartModalWithData(sert);
                } else {
                    this.assignParticipantTitles();
                }
            } else {
                // Create new organization chart for this event
                const newSert = new SertOrganizationChart({
                    accountId: this.event.accountId,
                    contextId: this.event.id,
                });
                this.sertOrgChartService.create(newSert).subscribe(createdSert => {
                    this.currentSert = createdSert;
                    if (openModal) {
                        this.openSertOrgChartModalWithData(createdSert);
                    } else {
                        this.assignParticipantTitles();
                    }
                });
            }
        });
    }

    sertOrgChartUpdated(sert: SertOrganizationChart, sendToServer = true): void {
        if (sendToServer) {
            this.socketService.sertOrgChartUpdated(sert);
        } else {
            this.currentSert = sert;
            const componentInstance = this.sertOrgCurrentModalRef?.getContentComponent();
            if (componentInstance) {
                componentInstance.sert = this.currentSert;
            }
            this.assignParticipantTitles();
        }
    }

    /**
     * Handle incoming SERT chart update from other users
     */
    private handleSertChartUpdate(updateData: { type: string; data: any }): void {
        console.log('Received SERT chart update:', updateData);

        // Update the current SERT organization chart data
        const componentInstance = this.sertOrgCurrentModalRef?.getContentComponent();
        if (componentInstance && componentInstance.syncSertUpdate) {
            componentInstance.syncSertUpdate(updateData.type, updateData.data);
        }

        // Also update participant titles if needed
        this.assignParticipantTitles();
    }

    private openSertOrgChartModalWithData(sert: SertOrganizationChart): void {
        this.closeSertOrgModal(); // Clean up reference
        this.currentSert = sert;
        this.sertOrgCurrentModalRef = this.modalService.create({
            nzTitle: `${this.displayTerms.SERT.shortForm} Organization Chart`,
            nzContent: SertOrganizationChartComponent,
            nzWidth: '90%',
            nzStyle: { top: '5%' },
            nzBodyStyle: {
                height: '80vh',
                overflow: 'hidden',
                padding: '0',
            },
            nzFooter: this.sertOrgModalFooterTemplate,
            nzClosable: true,
            nzMaskClosable: false,
            nzData: {
                sert: sert,
                accountId: this.event.accountId,
            },
        });

        this.sertOrgCurrentModalRef.afterClose.subscribe(() => {
            // Called during Close button click, X mark click and ESC press when modal open
            // Call inviteSertUsers to invite users in the current event
            if (this.currentSert) {
                this.inviteSertUsers(this.currentSert);
            }
        });

        // Subscribe to component outputs
        const componentInstance = this.sertOrgCurrentModalRef.getContentComponent();
        if (componentInstance) {
            componentInstance.showActiveOnly = this.sertOrgChartShowActiveOnly;
            componentInstance.teamAdded.subscribe((data: any) => {
                console.log('Team added:', data);
                this.socketService.sendSertChartUpdate('team-added', data);
            });
            componentInstance.teamRemoved.subscribe((data: any) => {
                console.log('Team removed:', data);
                this.socketService.sendSertChartUpdate('team-removed', data);
            });
            componentInstance.teamUserRemoved.subscribe((data: any) => {
                console.log('Team user removed:', data);
                this.socketService.sendSertChartUpdate('team-user-removed', data);
            });
            componentInstance.teamUserUpdated.subscribe((data: any) => {
                console.log('Team user updated:', data);
                this.socketService.sendSertChartUpdate('team-user-updated', data);
            });
        }
    }

    private inviteSertUsers(sert: SertOrganizationChart): void {
        this.sertOrgChartUpdated(this.currentSert!, true);
        if (this.canAddRemoveParticipants === false) {
            return;
        }
        const usersInSert: number[] = [];
        sert.sertData.independentUsers
            .filter(user => user.userId !== null && user.active === true)
            .forEach(user => {
                if (user.userId) {
                    usersInSert.push(user.userId);
                }
            });
        sert.sertData.groups.forEach(group => {
            group.teams.forEach(team => {
                team.users
                    .filter(user => user.userId !== null && user.active === true)
                    .forEach(user => {
                        if (user.userId) {
                            usersInSert.push(user.userId);
                        }
                    });
            });
        });
        this.assignParticipantTitles();

        const usersToBeInvited = usersInSert.filter(userId => !this.activeParticipants.some(p => p.userId === userId));
        if (usersToBeInvited.length <= 0) {
            return;
        }

        const tableAU = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        tableAU.search.accountId = this.event.accountId;
        tableAU.search.userIds = usersToBeInvited;

        this.rosterService.getAllAtOnce(tableAU).subscribe(response => {
            if (response.data && response.data.length > 0) {
                response.data.forEach(accountUser => {
                    this.addParticipant(accountUser.user, true);
                });
            }
        });
    }

    private assignParticipantTitles(): void {
        if (!this.currentSert) {
            return;
        }
        this.participantTitles = {};
        this.currentSert.sertData.independentUsers
            .filter(user => user.userId !== null && user.active === true)
            .forEach(user => {
                if (user.userId) {
                    const roleName = this.sertRoles.find(role => role.id === user.roleId)?.name || '';
                    if (roleName) {
                        const existingTitle = this.participantTitles[user.userId] || '';
                        this.participantTitles[user.userId] = existingTitle ? `${existingTitle}, ${roleName}` : roleName;
                    }
                }
            });
        this.currentSert.sertData.groups.forEach(group => {
            group.teams.forEach(team => {
                team.users
                    .filter(user => user.userId !== null && user.active === true)
                    .forEach(user => {
                        if (user.userId) {
                            const roleName = this.sertRoles.find(role => role.id === user.roleId)?.name || '';
                            if (roleName) {
                                const existingTitle = this.participantTitles[user.userId] || '';
                                this.participantTitles[user.userId] = existingTitle ? `${existingTitle}, ${roleName}` : roleName;
                            }
                        }
                    });
            });
        });
    }

    // Modal footer template methods
    autoGenerateSertOrgChart(): void {
        if (this.currentSert && this.sertOrgCurrentModalRef) {
            this.sertOrgChartService.autoGenerateChart(this.currentSert.id).subscribe((updatedSert: SertOrganizationChart) => {
                this.currentSert = updatedSert;
                this.inviteSertUsers(updatedSert);
                const componentInstance = this.sertOrgCurrentModalRef?.getContentComponent();
                if (componentInstance) {
                    componentInstance.sert = updatedSert;
                }
            });
        }
    }

    toggleSertOrgShowActive(): void {
        if (!this.currentSert) {
            return;
        }
        this.currentSert.showActive = !this.currentSert.showActive;
        if (this.sertOrgCurrentModalRef) {
            const componentInstance = this.sertOrgCurrentModalRef.getContentComponent();
            if (componentInstance) {
                componentInstance.showActiveOnly = this.sertOrgChartShowActiveOnly;
            }
        }
    }

    downloadSertOrgPdf(): void {
        this.saveSertOrgChartInternal(() => {
            this.sertOrgChartService.downloadPdf(this.currentSert!.id, this.sertOrgChartShowActiveOnly).subscribe(response => {
                SaveAsHelper.pdf(response, 'Sert Organization Chart.pdf');
            });
        });
    }

    closeSertOrgModal(): void {
        if (!this.sertOrgCurrentModalRef) {
            return;
        }
        this.saveSertOrgChartInternal(() => {
            if (this.sertOrgCurrentModalRef) {
                this.sertOrgCurrentModalRef.destroy();
                this.sertOrgCurrentModalRef = null;
            }
        });
    }

    saveSertOrgChart(): void {
        this.saveSertOrgChartInternal(() => {
            this.sertOrgCurrentModalRef?.destroy();
            this.sertOrgCurrentModalRef = null;
        });
    }

    private saveSertOrgChartInternal(onSuccess?: () => void): void {
        if (!this.currentSert) {
            return;
        }
        this.sertOrgChartService.update(this.currentSert.id, this.currentSert).subscribe((updatedSert: SertOrganizationChart) => {
            this.currentSert = updatedSert;
            this.inviteSertUsers(updatedSert);
            onSuccess?.();
        });
    }

    handleReportUpdated(reportFormUpdated: ReportFormUpdated, sendToServer = true): void {
        // Update the local report data with the new values
        if (sendToServer) {
            this.socketService.sendReportFormUpdated(reportFormUpdated);
        }

        if (this.fillFormMenuComponent) {
            this.fillFormMenuComponent.updateReport(reportFormUpdated);
        }
    }

    /**
     * Handle incoming access request from a user
     */
    private handleAccessRequest(message: SocketMessage): void {
        const request = message.data as UserAccessRequest;

        // Only show to event commanders
        if (!this.isEventCommander) {
            return;
        }

        this.pendingAccessRequests.push(request);

        // Show access request modal with approve/deny footer buttons
        const modalRef = this.modalService.create({
            nzTitle: 'Access Request',
            nzContent: `<p><strong>${request.name}</strong> is requesting access to this event.</p><p>Email: ${request.email}</p>${
                request.reason ? `<p>Reason: ${request.reason}</p>` : ''
            }`,
            nzWidth: '400px',
            nzMaskClosable: false,
            nzFooter: [
                {
                    label: 'Approve',
                    type: 'primary',
                    onClick: () => {
                        this.approveAccess(request);
                        modalRef.close();
                    },
                },
                {
                    label: 'Deny',
                    type: 'primary',
                    danger: true,
                    onClick: () => {
                        this.denyAccess(request);
                        modalRef.close();
                    },
                },
            ],
        });
    }

    /**
     * Approve access request as event initiator
     */
    approveAccess(request: UserAccessRequest): void {
        this.rosterService.getById(this.event.accountId, request.userId).subscribe({
            next: (accountUser: AccountUser) => {
                if (accountUser) {
                    this.socketService.approveAccess(accountUser.user);
                    // Remove from pending
                    this.pendingAccessRequests = this.pendingAccessRequests.filter(p => p.requestId !== request.requestId);
                }
            },
            error: error => {
                console.log(error);
            },
        });
    }

    /**
     * Deny access request as event initiator
     */
    denyAccess(request: UserAccessRequest): void {
        this.socketService.denyAccess(request.userId);

        // Remove from pending
        this.pendingAccessRequests = this.pendingAccessRequests.filter(p => p.requestId !== request.requestId);
    }

    /**
     * Open pending access requests modal
     */
    openAccessRequests(): void {
        this.modalService.create({
            nzTitle: 'Pending Access Requests',
            nzContent: this.accessRequestModal,
            nzData: { requests: this.pendingAccessRequests },
            nzFooter: [{ label: 'Close', type: 'default' }],
        });
    }

    /**
     * Open event logs modal
     */
    openEventLogsModal(): void {
        this.modalService.create({
            nzTitle: `Event Logs - ${this.event.title}`,
            nzContent: EventLogComponent,
            nzWidth: '90%',
            nzStyle: { top: '5%' },
            nzBodyStyle: {
                height: '80vh',
                overflow: 'hidden',
                padding: '0',
            },
            nzFooter: null,
            nzClosable: true,
            nzMaskClosable: true,
            nzData: {
                eventId: this.event.id,
                canCreateUpdateForms: this.canCreateUpdateForms,
            },
        });
    }

    /**
     * Handle tab switch - refresh observer to mark visible messages as read when chat tab is activated
     */
    onChatTabActivated(): void {
        if (this.chatComponent) {
            // Refresh the observer to track newly visible messages in the viewport
            this.chatComponent.refreshMessageObserver();
        }
    }

    /**
     * Handle thread-entered event from chat component
     * Select the corresponding pin on the canvas to provide visual feedback
     */
    private handleThreadEntered(event: Event): void {
        const customEvent = event as CustomEvent;
        const { referenceId } = customEvent.detail;

        if (referenceId) {
            // Use pin manager to programmatically select the pin
            this.mapTabManager.getPinManager().selectPinProgrammatically(referenceId);
        }
    }

    /**
     * Handle thread-exited event from chat component
     * Deselect all pins on the canvas
     */
    private handleThreadExited(event: Event): void {
        // Use pin manager to programmatically deselect all pins
        this.mapTabManager.getPinManager().deselectAllPinsProgrammatically();
    }
}
