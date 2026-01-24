import { Transform, Type, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { User } from './user';
import { parse } from 'date-fns';
import { ISearch } from '../utilities/nz-table.adapter';
import { ExternalUser } from './types/external-user.type';
import { ValidationStatus, SelectStatus } from './types/import.type';
import { CertificationType } from './certification-type';
import { LogContext, MapTransform } from './types/logs.type';

export class Training extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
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
    presentedBy: ExternalUser[] = [];
    @Transform(({ value }) => (value ? parse(value, 'yyyy-MM-dd', 0) : null), { toClassOnly: true })
    completedDate!: Date;
    @Transform(({ value }) => (value ? parse(value, 'HH:mm:ss', new Date()) : null), { toClassOnly: true })
    startTime!: Date;
    @Transform(({ value }) => (value ? parse(value, 'HH:mm:ss', new Date()) : null), { toClassOnly: true })
    endTime!: Date;
    duration!: number;
    nameOfTraining!: string;
    certificationTypeId: number | null = null;
    @Transform(({ value }) => (value ? plainToClass(CertificationType, value) : null), { toClassOnly: true })
    certificationType: CertificationType | null = null;
    attachments!: string[];
    description!: string;
    comments!: string;
    createdByUser: User | null = null;
    updatedByUser: User | null = null;
    @Type(() => TrainingParticipant)
    participants: TrainingParticipant[] = [];
    @Transform(({ value }) => (value ? new LogContext(value) : null), { toClassOnly: true })
    trainingLogs: LogContext | null = null;
    @MapTransform()
    participantLogs: Map<string, LogContext> | null = null;
}

export class TrainingParticipant {
    id!: number;
    @Transform(({ value }) => (value ? plainToClass(Training, value) : null), { toClassOnly: true })
    training!: Training;
    trainingId!: number;
    accountId: number | null = null;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account: Account | null = null;
    @Transform(({ value }) => (value ? plainToClass(User, value) : null), { toClassOnly: true })
    user: User | null = null;
    userId: number | null = null;
    name!: string;
    organization!: string;
    position!: string;
    telephone!: string;
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    createUser: { linkToAccountId: number } = { linkToAccountId: 0 };
}

export class TrainingSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'others' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    parentAccountId = 0;
    completedDateRange: Date[] = [];
}
