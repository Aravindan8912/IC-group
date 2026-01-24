import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { ISearch } from '../utilities/nz-table.adapter';
import { ValidationStatus, SelectStatus, ImportStatus } from './types/import.type';
import { RecommendedAction } from './types/recommended-action.type';

export class EmergencyNumber extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    serviceName = '';
    category = '';
    sortOrder!: number;
    telephones: string[] = [];
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    recommendedAction: RecommendedAction = 'None';
    possibleAction: RecommendedAction[] = [];
    selectedAction: RecommendedAction = 'None';
    recommendedId = 0;
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;
}

export class EmergencyNumberSearch implements ISearch {
    fieldList: { [key: string]: string } = { serviceName: 'Service Name' };
    field: 'serviceName' | 'others ' = 'serviceName';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
}
