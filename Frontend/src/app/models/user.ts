import { Transform, Type, plainToClass } from 'class-transformer';
import { BaseEntity } from './base';
import { Certification } from './types/certification.type';
import { AccountUser } from './account-user';
import { ISearch } from '../utilities/nz-table.adapter';
import { ValidationStatus, SelectStatus, ImportStatus } from './types/import.type';
import { UserAddress } from './user-address';
import { RecommendedAction } from './types/recommended-action.type';

export class User extends BaseEntity {
    id!: number;
    userName!: string;
    name!: string;
    emails!: string[];
    telephones!: string[];
    @Transform(({ value }) => (value ? plainToClass(UserAddress, value) : null), { toClassOnly: true })
    address: UserAddress | null = null;
    certifications!: Certification[];
    @Type(() => AccountUser)
    userAccounts!: AccountUser[] | null;
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    recommendedAction: RecommendedAction = 'None';
    possibleAction: RecommendedAction[] = [];
    selectedAction: RecommendedAction = 'None';
    recommendedId = 0;
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;
}

export class UserSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name', userName: 'User Name' };
    field: 'name' | 'userName' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
}
