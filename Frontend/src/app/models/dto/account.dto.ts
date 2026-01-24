import { Account } from '../account';
import { ValidationStatus, SelectStatus, ImportStatus } from '../types/import.type';
import { User } from '../user';

export class AccountDto {
    account!: Account;
    principal!: User;
    itContact!: User;
    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;
}
