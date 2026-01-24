import { ISearch } from '../utilities/nz-table.adapter';
import { ValidationStatus, SelectStatus, ImportStatus } from './types/import.type';

export class Signal {
    id!: number;
    name!: string;
    originalName!: string;
    description!: string;
    communicationType!: string;
    isBuiltIn = false;
    forAccountIds: number[] = [];
    originalCommunicationType!: string;
    originalDescription!: string;
    idByAccountId: number | null = null;
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;

    constructor(value: { id: number; name: string } | null = null) {
        if (value) {
            this.id = value.id;
            this.name = value.name;
        }
    }
}

export class SignalSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'all';
    accountId = 0;
}
