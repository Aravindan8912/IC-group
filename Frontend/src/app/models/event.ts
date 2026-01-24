import { plainToClass, Transform, Type } from 'class-transformer';
import { BaseEntity } from './base';
import { ISearch } from '../utilities/nz-table.adapter';
import { MapTab } from './types/map-tab.type';
import { Account } from './account';
import { EmergencyEventStatus } from './types/event.type';
import { User } from './user';
import { SiteStatusReport } from './site-status-report';
import { EventUpdateReport } from './event-update-report';
import { IncidentCharacteristics } from './incident-characteristics';
import { EmergencyResourceRequest } from './emergency-resource-request';
import { DamageAssessmentReport } from './damage-assessment-report';

export class EmergencyEvent extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    eventType!: string[];
    title!: string;
    description: string | null = null;
    status: EmergencyEventStatus = EmergencyEventStatus.Active;
    @Transform(({ value }) => (value ? plainToClass(Date, value) : undefined), { toClassOnly: true })
    startDate?: Date;
    @Transform(({ value }) => (value ? plainToClass(Date, value) : undefined), { toClassOnly: true })
    endDate?: Date;
    eventCommanderId?: number;
    @Transform(({ value }) => plainToClass(User, value), { toClassOnly: true })
    eventCommander?: User;
    @Type(() => EmergencyEventParticipant)
    participants: EmergencyEventParticipant[] = [];
    mapTabs: MapTab[] = [];
}

export interface ParticipantPermissions {
    canAddRemoveParticipants: boolean;
    canCreateUpdateForms: boolean;
    canCreateUpdateCharts: boolean;
}

export class EmergencyEventParticipant {
    id!: number;
    eventId!: number;
    userId?: number;
    @Transform(({ value }) => (value ? plainToClass(User, value) : undefined), { toClassOnly: true })
    user?: User;
    isActive!: boolean;
    isGuest!: boolean;
    guestName?: string;
    guestEmail?: string;
    joinedAt?: Date;
    permissions!: ParticipantPermissions;

    get name(): string {
        return this.user ? this.user.name : this.guestName || 'Guest';
    }
}
export class EmergencyEventSearch implements ISearch {
    fieldList: { [key: string]: string } = {
        title: 'Title',
        eventType: 'Event Type',
        description: 'Description',
    };
    field: 'title' | 'eventType' | 'description' = 'title';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    status: EmergencyEventStatus | null = null;
    dateRange?: Date[];
}

export interface InviteGuestResponse {
    success: boolean;
    invitationsSent: number;
}

export interface ReportFormUpdated {
    updatedType: 'siteStatus' | 'eventUpdate' | 'incidentCharacteristics' | 'emergencyResource' | 'damageAssessment';
    updatedReport: SiteStatusReport | EventUpdateReport | IncidentCharacteristics | EmergencyResourceRequest | DamageAssessmentReport;
}
