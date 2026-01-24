import { Transform, plainToClass } from 'class-transformer';
import { BaseEntity } from './base';
import { Account } from './account';
import { DamageAssessmentItem } from './types/damage-assessment-report.type';
import { ISearch } from '../utilities/nz-table.adapter';

export class DamageAssessmentReport extends BaseEntity {
    id = 0;
    accountId = 0;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account?: Account;
    eventId = 0;
    assessmentDate: Date | null = null;
    damageAssessments: DamageAssessmentItem[] | null = null;
    notes: string | null = null;
    safeForReoccupancy: boolean | null = null;
    closedDueToHazardousCondition: boolean | null = null;
    correctiveMeasures: string | null = null;
}

export class DamageAssessmentReportSearch implements ISearch {
    fieldList: { [key: string]: string } = { title: 'Title' };
    field = 'title';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    eventId = 0;
}
