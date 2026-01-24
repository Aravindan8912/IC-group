import { ISearch } from '../utilities/nz-table.adapter';
import { BaseEntity } from './base';

export class StaffType extends BaseEntity {
    id!: number;
    name!: string;
    description!: string;
}

export class StaffTypeSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
}
