import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from './base.service';
import { Assert } from '../../utilities/assert';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import * as urls from '../../utilities/urls';
import { CohortName, CohortNameSearch } from 'src/app/models/drill-record';

@Injectable({
    providedIn: 'root',
})
export class CohortNameService extends BaseCrudHttpService<CohortNameSearch, CohortName> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SharedUrls.cohortNames);
    }

    transformFn: (value: unknown) => CohortName = (value: unknown) => plainToClass(CohortName, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<CohortNameSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<CohortNameSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        return qb;
    };
}
