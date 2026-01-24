import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { User } from './user';
import { ISearch } from '../utilities/nz-table.adapter';
import { parse } from 'date-fns';
import { AccountUser } from './account-user';

export class SafetyCommitteeMinute extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
    @Transform(({ value }) => value.map((v: unknown) => (v ? plainToClass(SafetyCommitteeMinuteAttendee, v) : {})), { toClassOnly: true })
    attendees!: SafetyCommitteeMinuteAttendee[];
    @Transform(({ value }) => (value ? parse(value, 'yyyy-MM-dd', 0) : null), { toClassOnly: true })
    meetingDate!: Date;
    minutes!: string[];
    comments!: string;
    createdByUser: User | null = null;
    updatedByUser: User | null = null;
}

export class SafetyCommitteeMinuteAttendee {
    id!: number;
    @Transform(({ value }) => (value ? plainToClass(SafetyCommitteeMinute, value) : null), { toClassOnly: true })
    safetyCommitteeMinute!: SafetyCommitteeMinute;
    safetyCommitteeMinuteId!: number;
    @Transform(({ value }) => (value ? plainToClass(User, value) : null), { toClassOnly: true })
    user!: User;
    userId!: number;

    static from(au: AccountUser): SafetyCommitteeMinuteAttendee {
        const attendee = new SafetyCommitteeMinuteAttendee();
        attendee.user = au.user;
        attendee.userId = au.userId;
        return attendee;
    }
}

export class SafetyCommitteeMinuteSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'others' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    meetingDateRange: Date[] = [];
}
