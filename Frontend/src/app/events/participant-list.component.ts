import { Component, Input, Output, EventEmitter, ViewChild, TemplateRef } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { EmergencyEvent, EmergencyEventParticipant, ParticipantPermissions } from '../models/event';
import { SertRole } from '../models/sert-role';
import { AuthService } from '../auth/auth.service';
import { RosterInfoComponent } from '../roster/roster-info.component';
import { Roles } from '../models/helpers/role.helper';

@Component({
    selector: 'app-participant-list',
    templateUrl: './participant-list.component.html',
})
export class ParticipantListComponent {
    @Input() event!: EmergencyEvent;
    @Input() isEventCommander = false;
    @Input() onlineParticipants: Set<number> = new Set();
    @Input() participantTitles: { [participantId: number]: string } = {};
    @Input() sertRoles: SertRole[] = [];
    @Input() currentParticipantId: number | null = null;
    @Input() canAddRemoveParticipants = false; // New input to control visibility of add/remove button

    @Output() removeParticipant = new EventEmitter<number>();
    @Output() updateParticipantPermissions = new EventEmitter<{ participantId: number; permissions: ParticipantPermissions }>();

    @ViewChild('permissionModal', { static: false }) permissionModal!: TemplateRef<any>;

    selectedParticipant: EmergencyEventParticipant | null = null;
    permissionForm: FormGroup;
    modalRef: NzModalRef | null = null;

    constructor(
        public authService: AuthService,
        private fb: FormBuilder,
        private modal: NzModalService
    ) {
        this.permissionForm = this.fb.group({
            canAddRemoveParticipants: [false],
            canCreateUpdateForms: [false],
            canCreateUpdateCharts: [true],
        });
    }

    get activeParticipants(): EmergencyEventParticipant[] {
        return this.event.participants.filter(p => p.isActive !== false).sort((a, b) => a.name.localeCompare(b.name));
    }

    isParticipantOnline(participantId: number): boolean {
        return this.onlineParticipants.has(participantId);
    }

    participantIsNotCommander(userId: number | undefined): boolean {
        return this.event.eventCommanderId !== userId;
    }

    participantIsNotSelf(userId: number | undefined): boolean {
        return this.authService.getUserId() !== userId;
    }

    currentUserIsCommanderOrAdmin(): boolean {
        // Check if current user is the event commander or has admin (Principal) role
        return this.isEventCommander || this.authService.getRoleId() === Roles.Principal;
    }

    onRemoveParticipant(participantId: number): void {
        this.removeParticipant.emit(participantId);
    }

    trackByParticipant(index: number, participant: EmergencyEventParticipant): number {
        return participant.id || participant.userId || index;
    }

    openPermissionModal(participant: EmergencyEventParticipant): void {
        this.selectedParticipant = participant;

        // Load current permissions if they exist
        this.permissionForm.setValue({
            canAddRemoveParticipants: participant.permissions?.canAddRemoveParticipants ?? false,
            canCreateUpdateForms: participant.permissions?.canCreateUpdateForms ?? false,
            canCreateUpdateCharts: participant.permissions?.canCreateUpdateCharts ?? true,
        });

        this.modalRef = this.modal.create({
            nzTitle: 'Update Permissions for ' + participant.name,
            nzContent: this.permissionModal,
            nzFooter: null,
            nzWidth: 500,
        });
    }

    openParticipantInfo(participant: EmergencyEventParticipant): void {
        this.modal.create({
            nzTitle: 'Participant Info',
            nzContent: RosterInfoComponent,
            nzData: {
                accountId: this.event.accountId,
                userId: participant.userId,
            },
            nzWidth: '650px',
            nzClosable: true,
            nzOkText: null,
            nzCancelText: 'Close',
        });
    }

    closePermissionModal(): void {
        if (this.modalRef) {
            this.modalRef.close();
        }
        this.selectedParticipant = null;
        this.permissionForm.reset();
    }

    onUpdatePermissions(): void {
        if (this.permissionForm.valid && this.selectedParticipant) {
            const permissions = {
                participantId: this.selectedParticipant.id,
                permissions: this.permissionForm.value as ParticipantPermissions,
            };

            this.updateParticipantPermissions.emit(permissions);
            this.closePermissionModal();
        }
    }
}
