import { ISearch } from '../utilities/nz-table.adapter';
import { ValidationStatus, SelectStatus, ImportStatus } from './types/import.type';

export class StaffRole {
    id!: number;
    name!: string;
    originalName!: string;
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;
}

export class StaffRoleSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'all';
    accountId = 0;
}
