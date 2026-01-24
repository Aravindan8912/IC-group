import { ISearch } from '../utilities/nz-table.adapter';
import { BaseEntity } from './base';

export class CertificationType extends BaseEntity {
    id!: number;
    name = '';
    description = '';
}

export class CertificationTypeSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
}
