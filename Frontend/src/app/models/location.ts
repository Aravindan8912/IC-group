import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { ISearch } from '../utilities/nz-table.adapter';
import { ValidationStatus, SelectStatus, ImportStatus } from './types/import.type';
import { RecommendedAction } from './types/recommended-action.type';

export class Location extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    name = '';
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    recommendedAction: RecommendedAction = 'None';
    possibleAction: RecommendedAction[] = [];
    selectedAction: RecommendedAction = 'None';
    recommendedId = 0;
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;
}

export class LocationSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'others ' = 'name';
    value = '';
    isLetterSearch = true;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
}
