import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { GuideTypes } from './types/guides.type';
import { ISearch } from '../utilities/nz-table.adapter';
import { BaseEntity } from './base';

export class GuideSection {
    id = 0;
    guideId = 0;
    sectionId = 0;
    templateId = 0;
    name = '';
    data!: never;
}

export class Guide extends BaseEntity {
    id = 0;
    accountId = 0;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
    name = '';
    guideType = GuideTypes.SchoolEmergencyReferenceGuide;
    @Transform(({ value }) => (value ? value.map((s: unknown) => plainToClass(GuideSection, s)) : []), { toClassOnly: true })
    sections: GuideSection[] = [];
}

export class GuideSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    guideType?: GuideTypes;
}
