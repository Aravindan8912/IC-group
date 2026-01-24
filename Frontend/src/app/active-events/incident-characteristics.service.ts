import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { IncidentCharacteristics, IncidentCharacteristicsSearch } from '../models/incident-characteristics';
import { Observable, map } from 'rxjs';

@Injectable()
export class IncidentCharacteristicsService extends BaseCrudHttpService<IncidentCharacteristicsSearch, IncidentCharacteristics> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.IncidentCharacteristicsUrls.base);
    }

    transformFn: (value: unknown) => IncidentCharacteristics = (value: unknown) => plainToClass(IncidentCharacteristics, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<IncidentCharacteristicsSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<IncidentCharacteristicsSearch>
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

    getIncidentCharacteristicsReports(accountId: number, eventId: number): Observable<IncidentCharacteristics[]> {
        return this.httpClient
            .get<IncidentCharacteristics[]>(`${urls.IncidentCharacteristicsUrls.base}/get-all/${accountId}/${eventId}`)
            .pipe(map(response => response.map(this.transformFn)));
    }

    createIncidentCharacteristics(accountId: number, eventId: number): Observable<IncidentCharacteristics> {
        return this.httpClient
            .post<IncidentCharacteristics>(`${urls.IncidentCharacteristicsUrls.base}/${accountId}/${eventId}`, {})
            .pipe(map(response => this.transformFn(response)));
    }

    downloadPdf(id: number): Observable<Blob> {
        return this.httpClient.get(`${urls.IncidentCharacteristicsUrls.base}/download/${id}`, { responseType: 'blob' });
    }
}
