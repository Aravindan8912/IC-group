import { plainToClass, Transform, Type } from 'class-transformer';
import { BaseEntity } from './base';
import { Account } from './account';
import { User } from './user';
import { ISearch } from '../utilities/nz-table.adapter';
import { Role } from './role';
import { CustomData } from './types/custom-data.type';
import { StaffPosition } from './staff-position';
import { StaffType } from './staff-type';
import { UserPhoto } from './user-photo';

export class AccountUser extends BaseEntity {
    accountId!: number;
    userId!: number;
    roleId!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    @Transform(({ value }) => plainToClass(User, value), { toClassOnly: true })
    user!: User;
    @Transform(({ value }) => plainToClass(Role, value), { toClassOnly: true })
    role!: Role;
    @Transform(({ value }) => (value ? plainToClass(StaffType, value) : null), { toClassOnly: true })
    staffType: StaffType | null = null;
    staffTypeId: number | null = null;
    @Transform(({ value }) => (value ? plainToClass(StaffPosition, value) : null), { toClassOnly: true })
    staffPosition: StaffPosition | null = null;
    staffPositionId: number | null = null;
    @Transform(({ value }) => (value ? plainToClass(StaffPosition, value) : null), { toClassOnly: true })
    staffPositionAccount: StaffPosition | null = null;
    staffPositionAccountId: number | null = null;
    specificRole!: string;
    customData: CustomData = { title: '', idNumber: '', radio: '', roomNumber: '', hireDate: '', departureDate: '' };
    @Type(() => UserPhoto)
    photos: UserPhoto[] = [];

    getStaffPosition(isSchoolView = false) {
        return isSchoolView && this.staffPositionAccount
            ? this.staffPositionAccount.name
            : this.staffPosition?.originalName || this.staffPosition?.name || 'Not Assigned';
    }
}

export class AccountUserSearch implements ISearch {
    fieldList: { [key: string]: string } = { 'u.name': 'Name', 'u.userName': 'User Name' };
    field: 'u.name' | 'u.userName' = 'u.name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    parentAccountId = 0;
    userId = 0;
    userIds: number[] = [];
    accountTypeId = 0;
    phone = '';
    roles: number[] = [];
}
