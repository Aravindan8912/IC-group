import { Transform, plainToClass } from 'class-transformer';
import { AccountAddress } from './account-address';
import { AccountType } from './account-type';
import { BaseEntity } from './base';
import { ISearch } from '../utilities/nz-table.adapter';
import { Assert } from '../utilities/assert';
import { AccountUser } from './account-user';
import { Roles } from './helpers/role.helper';
import { User } from './user';
import { OnboardingStatus } from './types/onboarding-status.type';
import { ValidationStatus, SelectStatus, ImportStatus } from './types/import.type';
import { DisplayTerms } from './types/display-terms.type';

export class Account extends BaseEntity {
    id!: number;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    parentAccount: Account | null = null;
    parentAccountId: number | null = null;
    @Transform(({ value }) => plainToClass(AccountType, value), { toClassOnly: true })
    accountType!: AccountType;
    accountTypeId!: number;
    name!: string;
    gradeFrom!: string;
    gradeTo!: string;
    enrollments!: number;
    onboardingStatus!: OnboardingStatus;
    displayTerms!: DisplayTerms;
    contractPdf: string | null = null;
    @Transform(({ value }) => value.map((v: unknown) => (v ? plainToClass(AccountAddress, v) : {})), { toClassOnly: true })
    addresses!: AccountAddress[];

    @Transform(({ value }) => (value ? value.map((v: unknown) => (v ? plainToClass(AccountUser, v) : {})) : []), { toClassOnly: true })
    accountUsers: AccountUser[] | null = null;

    validationStatus: ValidationStatus = 'Valid';
    validationMessages: string[] = [];
    selectStatus: SelectStatus = 'unselected';
    importStatus: ImportStatus | null = null;

    get principal(): string {
        return this.accountUsers?.find(au => au.roleId === Roles.Principal)?.user.name || '';
    }

    get principalAccountUser(): AccountUser | null {
        return this.accountUsers?.find(au => au.roleId === Roles.Principal) || null;
    }

    get principalUser(): User | null {
        return this.accountUsers?.find(au => au.roleId === Roles.Principal)?.user || null;
    }

    get principalTelephones(): string[] {
        return this.accountUsers?.find(au => au.roleId === Roles.Principal)?.user.telephones || [];
    }

    get itContact(): string {
        return this.accountUsers?.find(au => au.roleId === Roles.ITAdmin)?.user.name || '';
    }

    get itContactAccountUser(): AccountUser | null {
        return this.accountUsers?.find(au => au.roleId === Roles.ITAdmin) || null;
    }

    get itContactUser(): User | null {
        return this.accountUsers?.find(au => au.roleId === Roles.ITAdmin)?.user || null;
    }

    get itContactTelephones(): string[] {
        return this.accountUsers?.find(au => au.roleId === Roles.ITAdmin)?.user.telephones || [];
    }

    get address(): string {
        return Assert.isNotEmptyArray(this.addresses) ? this.addresses[0].fullAddress : '';
    }

    get addressTelephones(): string[] {
        return Assert.isNotEmptyArray(this.addresses) ? this.addresses[0].telephones : [];
    }

    get addressWeb(): string {
        return Assert.isNotEmptyArray(this.addresses) ? this.addresses[0].web : '';
    }

    constructor() {
        super();
        this.addresses = [];
        this.accountUsers = [];
    }
}

export class AccountSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name', 'aa.city': 'City' };
    field: 'name' | 'aa.city' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountTypeId = 0;
    accountTypeIds: number[] = [];
    accountIds: number[] = [];
    parentAccountId: number | null = null;
}
