import { Transform, plainToClass } from 'class-transformer';
import { BaseEntity } from './base';
import { Account } from './account';
import { IncidentCharacteristicsContact } from './types/incident-characteristics.type';
import { ISearch } from '../utilities/nz-table.adapter';

export class IncidentCharacteristics extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    eventId!: number;
    incidentDate: Date | null = null;
    incidentTime: string | null = null;
    incidentLocation = '';
    incidentType = '';
    contacts: IncidentCharacteristicsContact[] | null = null;
    notes: string | null = null;
}

export class IncidentCharacteristicsSearch implements ISearch {
    fieldList: { [key: string]: string } = { incidentType: 'Incident Type' };
    field = 'incidentType';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    eventId = 0;
}
