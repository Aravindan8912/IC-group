import { ISearch } from '../utilities/nz-table.adapter';
import { ValidationStatus, SelectStatus, ImportStatus } from './types/import.type';
import { ExpandableTeamStructure, SertRoleAutoFillRule } from './types/sert.type';

export class SertRole {
    id!: number;
    groupName!: string;
    originalName!: string;
    name!: string;
    roleOrder!: number;
    canCustomize!: boolean;
    mustHaveName!: boolean;
    expandable!: boolean;
    teamStructure!: ExpandableTeamStructure;
    autoFillRules: SertRoleAutoFillRule[] = [];
    cannotFillRules: string[] = [];
    cannotFillErrorMessage!: string;
    jobDescription!: string;
    responsibilities!: string;
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;
}

export class SertRoleSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'all';
    accountId = 0;
}
