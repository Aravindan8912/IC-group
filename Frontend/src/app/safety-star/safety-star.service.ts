import { Injectable } from '@angular/core';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { SafetyStar, SafetyStarSearch } from '../models/safety-star';
import { HttpClient } from '@angular/common/http';
import { RequestQueryBuilder, CondOperator } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Observable } from 'rxjs';

@Injectable()
export class SafetyStarService extends BaseCrudHttpService<SafetyStarSearch, SafetyStar> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SafetyStarUrls.base);
    }

    transformFn: (value: unknown) => SafetyStar = (value: unknown) => plainToClass(SafetyStar, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<SafetyStarSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<SafetyStarSearch>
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
        if (Assert.isPositiveNumber(tableSearch.search.awardedToId)) {
            qb.setFilter({ field: 'awardedToId', operator: CondOperator.EQUALS, value: tableSearch.search.awardedToId });
        }
        return qb;
    };

    downloadFile(id: number): Observable<Blob> {
        return this.httpClient.get(`${urls.SafetyStarUrls.base}/download/${id}`, { responseType: 'blob' });
    }
}
