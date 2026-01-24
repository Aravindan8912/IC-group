import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { EmergencyEvent, EmergencyEventSearch, InviteGuestResponse } from 'src/app/models/event';
import { Observable } from 'rxjs';

@Injectable()
export class EmergencyEventService extends BaseCrudHttpService<EmergencyEventSearch, EmergencyEvent> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.EmergencyEventUrls.base);
    }

    transformFn: (value: unknown) => EmergencyEvent = (value: unknown) => plainToClass(EmergencyEvent, value);

    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<EmergencyEventSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<EmergencyEventSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.STARTS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        if (tableSearch.search.dateRange) {
            qb.setFilter({
                field: 'startDate',
                operator: CondOperator.GREATER_THAN_EQUALS,
                value: tableSearch.search.dateRange[0].toISOString(),
            });
            qb.setFilter({
                field: 'endDate',
                operator: CondOperator.LOWER_THAN_EQUALS,
                value: tableSearch.search.dateRange[1].toISOString(),
            });
        }

        return qb;
    };

    inviteGuest(eventId: number, emails: string[]): Observable<InviteGuestResponse> {
        return this.httpClient.post<InviteGuestResponse>(`${urls.EmergencyEventUrls.base}/${eventId}/invite-guest`, { emails });
    }

    downloadPdf(id: number, timezone: string): Observable<Blob> {
        return this.httpClient.get(`${urls.EmergencyEventUrls.base}/${id}/download`, {
            responseType: 'blob',
            params: { timezone },
        });
    }
}
