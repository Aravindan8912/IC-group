import { Transform, plainToClass } from 'class-transformer';
import { BaseEntity } from './base';
import { Account } from './account';
import { ResourceRequestTo, ResourceType, ResourceToSupport, ResourceRequestContact } from './types/emergency-resource-request.type';
import { ISearch } from '../utilities/nz-table.adapter';

export class EmergencyResourceRequest extends BaseEntity {
    id = 0;
    accountId = 0;
    @Transform(({ value }) => (value ? plainToClass(Account, value) : null), { toClassOnly: true })
    account?: Account;
    eventId = 0;
    requesterName = '';
    requestDate: Date | null = null;
    requestTime: string | null = null;
    resourceRequestNumber = '';
    requestMadeTo: ResourceRequestTo[] | null = null;
    requestMadeToOther = '';
    incidentLocation = '';
    resourceTypes: ResourceType[] | null = null;
    resourcesToSupport: ResourceToSupport[] | null = null;
    resourceDescription: string | null = null;
    quantityAndDuration = '';
    whenNeeded = '';
    deliveryLocation = '';
    contactPerson: ResourceRequestContact | null = null;
}

export class EmergencyResourceRequestSearch implements ISearch {
    fieldList: { [key: string]: string } = { requesterName: 'Requester Name', resourceRequestNumber: 'Request Number' };
    field = 'requesterName';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    accountId = 0;
    eventId = 0;
}
