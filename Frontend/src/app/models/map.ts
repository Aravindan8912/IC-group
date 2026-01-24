import { Transform, plainToClass } from 'class-transformer';
import { Account } from './account';
import { BaseEntity } from './base';
import { ISearch } from '../utilities/nz-table.adapter';

export class MapType extends BaseEntity {
    id!: number;
    name = '';
    description = '';
    sortOrder = 0;
    isEvacuationMapType = false;
}

export class Map extends BaseEntity {
    id!: number;
    accountId!: number;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account!: Account;
    name!: string;
    mapTypeId!: number;
    @Transform(({ value }) => (value ? plainToClass(MapType, value) : null), { toClassOnly: true })
    mapType!: MapType;
    file: string | null = null;
    isEvacuationMap = false;
    description: string | null = null;
    addressLine1: string | null = null;
    addressLine2: string | null = null;
    city: string | null = null;
    state: string | null = null;
    zip: string | null = null;

    get hasFullAddress(): boolean {
        return !!(this.addressLine1 || this.addressLine2 || this.city || this.state || this.zip);
    }

    get fullAddress(): string {
        return [
            this.addressLine2 ? [this.addressLine1, this.addressLine2].join(', ') : this.addressLine1,
            this.city,
            this.state,
            this.zip,
        ].join(', ');
    }
}

export class MapTypeSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
}

export class MapSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'others' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    mapTypeId = 0;
}

export type MapModalData = { accountId: number; map: Map | null; isEvacuationMap?: boolean };
