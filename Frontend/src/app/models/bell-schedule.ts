import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { ScheduleDaysMaskType } from './types/schedule-days.type';
import { ScheduleType } from './types/schedule.type';
import { ISearch } from '../utilities/nz-table.adapter';

export class BellSchedule extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
    type!: string;
    name!: string;
    scheduleDaysMask!: ScheduleDaysMaskType;
    schedule!: ScheduleType;
}

export class BellScheduleSearch implements ISearch {
    fieldList: { [key: string]: string } = { none: 'None' };
    field: 'none' | 'others ' = 'none';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
}
