import { ISearch } from '../utilities/nz-table.adapter';
import { BaseEntity } from './base';
import { ValidationStatus, SelectStatus, ImportStatus } from './types/import.type';

export class StaffPosition extends BaseEntity {
    id!: number;
    name!: string;
    description!: string;
    originalName!: string;
    idByAccountId: number | null = null;
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;

    constructor(value: Partial<StaffPosition> | null = null) {
        super();
        if (value && value.id) {
            this.id = value.id;
        }
        if (value && value.name) {
            this.name = value.name;
        }
    }
}

export class StaffPositionSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
}
