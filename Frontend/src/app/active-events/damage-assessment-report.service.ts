import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { DamageAssessmentReport, DamageAssessmentReportSearch } from '../models/damage-assessment-report';
import { Observable, map } from 'rxjs';

@Injectable()
export class DamageAssessmentReportService extends BaseCrudHttpService<DamageAssessmentReportSearch, DamageAssessmentReport> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.DamageAssessmentReportUrls.base);
    }

    transformFn: (value: unknown) => DamageAssessmentReport = (value: unknown) => plainToClass(DamageAssessmentReport, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<DamageAssessmentReportSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<DamageAssessmentReportSearch>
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

    getDamageAssessmentReports(accountId: number, eventId: number): Observable<DamageAssessmentReport[]> {
        return this.httpClient
            .get<DamageAssessmentReport[]>(`${urls.DamageAssessmentReportUrls.base}/get-all/${accountId}/${eventId}`)
            .pipe(map(response => response.map(this.transformFn)));
    }

    createDamageAssessmentReport(accountId: number, eventId: number): Observable<DamageAssessmentReport> {
        return this.httpClient
            .post<DamageAssessmentReport>(`${urls.DamageAssessmentReportUrls.base}/${accountId}/${eventId}`, {})
            .pipe(map(response => this.transformFn(response)));
    }

    downloadPdf(id: number): Observable<Blob> {
        return this.httpClient.get(`${urls.DamageAssessmentReportUrls.base}/download/${id}`, { responseType: 'blob' });
    }
}
