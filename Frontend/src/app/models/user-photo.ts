import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { User } from './user';
import { AccountUser } from './account-user';
import { ISearch } from '../utilities/nz-table.adapter';

export class UserPhoto {
    id!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    accountId!: number;
    @Transform(({ value }) => plainToClass(User, value), { toClassOnly: true })
    user: User | null = null;
    userId: number | null = null;
    @Transform(({ value }) => plainToClass(AccountUser, value), { toClassOnly: true })
    accountUser: AccountUser | null = null;
    name!: string;
    file!: string;
    originalName!: string;
}

export class UserPhotoSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'originalName' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'all';
    accountId = 0;
    userId = 0;
}
