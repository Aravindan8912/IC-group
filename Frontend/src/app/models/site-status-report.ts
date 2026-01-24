import { Transform, plainToClass } from 'class-transformer';
import { BaseEntity } from './base';
import { Account } from './account';
import { User } from './user';
import {
    SiteStatusReportCommunicationMethod,
    SiteStatusReportPersonnelStatus,
    SiteStatusReportStructuralDamage,
} from './types/site-status-report.type';
import { ISearch } from '../utilities/nz-table.adapter';
import { parse } from 'date-fns';

export class SiteStatusReport extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    eventId!: number;
    toRecipient!: string;
    fromSender!: string;
    location!: string;
    @Transform(({ value }) => (value ? parse(value, 'yyyy-MM-dd', 0) : null), { toClassOnly: true })
    reportDate: Date | null = null;
    reportTime: string | null = null;
    incidentCommanderId: number | null = null;
    @Transform(({ value }) => (value ? plainToClass(User, value) : null), { toClassOnly: true })
    incidentCommander?: User | null = null;
    communicationMethods: SiteStatusReportCommunicationMethod[] | null = null;
    personnelStatus!: SiteStatusReportPersonnelStatus;
    structuralDamage!: SiteStatusReportStructuralDamage[];
    notes: string | null = null;
}

export class SiteStatusReportSearch implements ISearch {
    fieldList: { [key: string]: string } = { title: 'Title' };
    field = 'title';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    eventId = 0;
}
