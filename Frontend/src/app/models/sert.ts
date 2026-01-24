import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { SertType } from './types/sert.type';
import { ISearch } from '../utilities/nz-table.adapter';

export class Sert extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
    sertData!: SertType;
}

export class SertSearch implements ISearch {
    fieldList: { [key: string]: string } = { none: 'None' };
    field: 'none' | 'nothing' = 'none';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'all';
    accountId = 0;
}
