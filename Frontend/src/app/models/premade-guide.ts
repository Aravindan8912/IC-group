import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { GuideTypes } from './types/guides.type';
import { ISearch } from '../utilities/nz-table.adapter';
import { BaseEntity } from './base';

export class PremadeGuide extends BaseEntity {
    id!: number;
    accountId = 0;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
    name = '';
    guideType = GuideTypes.SchoolEmergencyReferenceGuide;
    filePath = '';
}

export class PremadeGuideSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    guideType?: GuideTypes;
}
