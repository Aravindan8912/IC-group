export type ValidationStatus = 'Valid' | 'Invalid';
export type ValidationFilter = 'All' | 'Valid' | 'Invalid';
export type SelectStatus = 'selected' | 'unselected';

export type ImportStatus = 'Imported' | 'Rejected';
export type ImportFilter = 'All' | 'Imported' | 'Rejected';

export type ImportableData = {
    validationStatus: ValidationStatus;
    validationMessages: string[];
    selectStatus: SelectStatus;
    importStatus: ImportStatus | null;
};

export type ValidatableData = {
    validationStatus: ValidationStatus;
    validationMessages: string[];
    selectStatus: SelectStatus;
};
