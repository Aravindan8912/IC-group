import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { SertType } from './types/sert.type';
import { ISearch } from '../utilities/nz-table.adapter';
import { EmergencyEvent } from './event';

export class SertOrganizationChart extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
    name!: string;
    contextId: number | null = null;
    @Transform(({ value }) => (value ? plainToClass(EmergencyEvent, value) : null), { toClassOnly: true })
    context: EmergencyEvent | null = null;
    sertData!: SertType;
    showActive!: boolean;

    constructor(data: Partial<SertOrganizationChart> = {}) {
        super();
        Object.assign(this, data);
        this.sertData = data.sertData || {
            independentUsers: [],
            groups: [],
        };
    }
}

export class SertOrganizationChartSearch implements ISearch {
    fieldList: { [key: string]: string } = { none: 'None' };
    field: 'none' | 'nothing' = 'none';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'all';
    accountId = 0;
    contextId: number | null = null;
}
