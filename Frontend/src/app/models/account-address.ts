import { Transform, Type, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';

export class AccountAddress extends BaseEntity {
    id!: number;
    @Transform(({ value }) => plainToClass(Account, value), { toClassOnly: true })
    account!: Account;
    accountId!: number;
    addressLine1 = '';
    addressLine2: string | null = null;
    city = '';
    state = '';
    zip = '';
    telephones: string[] = [];
    web = '';
    photos: string[] = [];
    @Type(() => Number)
    latitude: number | null = null;
    @Type(() => Number)
    longitude: number | null = null;
    timeZoneId!: string;
    contractPdf: string | null = null;

    get fullAddress(): string {
        return [
            this.addressLine2 ? [this.addressLine1, this.addressLine2].join(', ') : this.addressLine1,
            this.city,
            this.state,
            this.zip,
        ].join(', ');
    }
}
