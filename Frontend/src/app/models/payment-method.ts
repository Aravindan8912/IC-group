import { BaseEntity } from "./base";
import { ImportStatus } from "./types/import.type";
import { SelectStatus } from "./types/import.type";
import { ValidationStatus } from "./types/import.type";

export class PaymentMethod extends BaseEntity {
    id!: number;
    name!: string;
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;
}
