import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { User } from './user';
import { parse } from 'date-fns';
import { ISearch } from '../utilities/nz-table.adapter';

export class SafetyStar extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    title = '';
    awardedToId: number | null = null;
    @Transform(({ value }) => (value ? plainToClass(User, value) : null), { toClassOnly: true })
    awardedTo: User | null = null;
    awardedBy = '';
    @Transform(({ value }) => (value ? parse(value, 'yyyy-MM-dd', 0) : null), { toClassOnly: true })
    dateAwarded: Date | null = null;
    comments = '';
}

export class SafetyStarSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'others' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    awardedToId = 0;
}

export type SafetyStarModalData = {
    accountId: number;
    safetyStar: SafetyStar | null;
    awardedToId?: number;
    lockAwardedToId?: boolean;
};
