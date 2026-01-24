import { BaseEntity } from './base';
import { EmergencyEvent } from './event';
import { ISearch } from '../utilities/nz-table.adapter';
import { Transform } from 'class-transformer';
import { parse } from 'date-fns';

export class EmergencyEventLog extends BaseEntity {
    id!: number;
    eventId!: number;
    @Transform(({ value }) => (value ? parse(value, 'yyyy-MM-dd', 0) : null), { toClassOnly: true })
    date!: Date;
    @Transform(({ value }) => (value ? parse(value, 'HH:mm:ss', new Date()) : null), { toClassOnly: true })
    time!: string;
    event!: string;

    emergencyEvent?: EmergencyEvent;

    constructor(init?: Partial<EmergencyEventLog>) {
        super();
        if (init) {
            Object.assign(this, init);
        }
    }
}

export class EmergencyEventLogSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'others' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    eventId = 0;
    dateFrom?: Date;
    dateTo?: Date;

    constructor(init?: Partial<EmergencyEventLogSearch>) {
        if (init) {
            Object.assign(this, init);
        }
    }
}
