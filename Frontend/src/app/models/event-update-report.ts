import { Transform, plainToClass } from 'class-transformer';
import { BaseEntity } from './base';
import { Account } from './account';
import { EventUpdateReportDamageType, EventUpdateReportAssistanceType } from './types/event-update-report.type';
import { ISearch } from '../utilities/nz-table.adapter';

export class EventUpdateReport extends BaseEntity {
    id = 0;
    accountId = 0;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account?: Account;
    eventId = 0;
    reporterName = '';
    reportDate: Date | null = null;
    reportTime: string | null = null;
    childrenRemaining: number | null = null;
    staffRemaining: number | null = null;
    peopleMissing: number | null = null;
    isEvacuated: boolean | null = null;
    evacuationLocation = '';
    studentReleaseInProgress: boolean | null = null;
    studentReleaseGateLocation = '';
    damageTypes: EventUpdateReportDamageType[] | null = null;
    assistanceTypes: EventUpdateReportAssistanceType[] | null = null;
    assistanceNumberRequired: number | null = null;
    noAssistanceRequired = false;
    notes: string | null = null;
}

export class EventUpdateReportSearch implements ISearch {
    fieldList: { [key: string]: string } = { title: 'Title' };
    field = 'title';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    eventId = 0;
}
