import { DrillRecord } from '../drill-record';
import { Law } from '../law';
import { Resource } from '../resource';
import { SafetyCommitteeMinute } from '../safety-committee-minute';
import { Training } from '../training';

export type Month = {
    name: string;
    value: number;
    startDate: Date;
    endDate: Date;
    minutes: SafetyCommitteeMinute[];
    drills: DrillRecord[];
};
export type Year = { name: string; value: number; startDate: Date; endDate: Date; months: Month[] };

export type MinuteModalData = { accountId: number; minute: SafetyCommitteeMinute | null };

export type DrillModalData = { accountId: number; drill: DrillRecord | null };

export type TrainingModalData = { parentAccountId: number; accountId: number; training: Training | null };

export type LawModalData = { law: Law | null };

export type ResourceModalData = { resource: Resource | null };
