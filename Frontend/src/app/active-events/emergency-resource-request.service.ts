import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { EmergencyResourceRequest, EmergencyResourceRequestSearch } from '../models/emergency-resource-request';
import { Observable, map } from 'rxjs';

@Injectable()
export class EmergencyResourceRequestService extends BaseCrudHttpService<EmergencyResourceRequestSearch, EmergencyResourceRequest> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.EmergencyResourceRequestUrls.base);
    }

    transformFn: (value: unknown) => EmergencyResourceRequest = (value: unknown) => plainToClass(EmergencyResourceRequest, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<EmergencyResourceRequestSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<EmergencyResourceRequestSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        if (Assert.isPositiveNumber(tableSearch.search.eventId)) {
            qb.setFilter({ field: 'eventId', operator: CondOperator.EQUALS, value: tableSearch.search.eventId });
        }
        return qb;
    };

    getEmergencyResourceRequests(accountId: number, eventId: number): Observable<EmergencyResourceRequest[]> {
        return this.httpClient
            .get<EmergencyResourceRequest[]>(`${urls.EmergencyResourceRequestUrls.base}/get-all/${accountId}/${eventId}`)
            .pipe(map(response => response.map(this.transformFn)));
    }

    createEmergencyResourceRequest(accountId: number, eventId: number): Observable<EmergencyResourceRequest> {
        return this.httpClient
            .post<EmergencyResourceRequest>(`${urls.EmergencyResourceRequestUrls.base}/${accountId}/${eventId}`, {})
            .pipe(map(response => this.transformFn(response)));
    }

    downloadPdf(id: number): Observable<Blob> {
        return this.httpClient.get(`${urls.EmergencyResourceRequestUrls.base}/download/${id}`, { responseType: 'blob' });
    }
}
