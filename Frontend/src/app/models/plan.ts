import { ISearch } from "../utilities/nz-table.adapter";
import { ImportStatus } from "./types/import.type";
import { SelectStatus } from "./types/import.type";
import { ValidationStatus } from "./types/import.type";

export class Plan {
    id!: number;
    name!: string;
    price!: number;
    description!: string;
    status!: string;
    accountId!: number[] | number | null; // Backend returns array, but can be single number for compatibility
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;
    
    /**
     * Get accountId as an array (for compatibility with backend)
     */
    getAccountIdArray(): number[] {
        if (!this.accountId) {
            return [];
        }
        if (Array.isArray(this.accountId)) {
            return this.accountId;
        }
        return [this.accountId as number];
    }
    
    /**
     * Get first accountId as a number (for compatibility with frontend)
     */
    getAccountId(): number | null {
        if (!this.accountId) {
            return null;
        }
        if (Array.isArray(this.accountId)) {
            return this.accountId.length > 0 ? this.accountId[0] : null;
        }
        return this.accountId as number;
    }
}

export class PlanSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' = 'name';
    value = '';
    isLetterSearch = true;
    records: 'all' = 'all';
}