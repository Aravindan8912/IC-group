import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { parse } from 'date-fns';
import { ISearch } from '../utilities/nz-table.adapter';
import { ExternalUser } from './types/external-user.type';
import { DrillScore } from './types/drill-score.type';
import { User } from './user';

export class DrillType extends BaseEntity {
    id!: number;
    name = '';
    groupName = '';
    description = '';
}

export class CohortName extends BaseEntity {
    id!: number;
    name = '';
    description = '';
}

export class CohortNameSearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
}

export class DrillRecord extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
    drillTypeId!: number | null;
    @Transform(({ value }) => (value ? plainToClass(DrillType, value) : null), { toClassOnly: true })
    drillType!: DrillType;
    cohortNameId!: number | null;
    @Transform(({ value }) => (value ? plainToClass(CohortName, value) : null), { toClassOnly: true })
    cohortName!: CohortName | null;
    @Transform(
        ({ value }) => {
            if (Array.isArray(value)) {
                return value.map(item => ({
                    name: item.name,
                    organization: item.organization || '',
                }));
            }
            return [];
        },
        { toClassOnly: true }
    )
    completedBy: ExternalUser[] = [];
    @Transform(
        ({ value }) => {
            if (Array.isArray(value)) {
                return value.map(item => ({
                    name: item.name,
                    organization: item.organization || '',
                }));
            }
            return [];
        },
        { toClassOnly: true }
    )
    trainTheTrainers: ExternalUser[] = [];
    @Transform(({ value }) => (value ? parse(value, 'yyyy-MM-dd', 0) : null), { toClassOnly: true })
    completedDate: Date | null = null;
    @Transform(({ value }) => (value ? parse(value, 'HH:mm:ss', new Date()) : null), { toClassOnly: true })
    startTime: Date | null = null;
    @Transform(({ value }) => (value ? parse(value, 'HH:mm:ss', new Date()) : null), { toClassOnly: true })
    endTime: Date | null = null;
    @Transform(({ value }) => (value ? parse(value, 'HH:mm:ss', new Date()) : null), { toClassOnly: true })
    timeTo50Feet: Date | null = null;
    score!: DrillScore | null;
    attachments!: string[];
    proceduralChanges!: string;
    comments!: string;
    createdByUser: User | null = null;
    updatedByUser: User | null = null;
}

export class DrillTypeSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
}
export class DrillRecordSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'others' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    completedDateRange: Date[] = [];
}
