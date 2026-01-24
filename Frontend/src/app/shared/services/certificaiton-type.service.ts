import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from './base.service';
import { Assert } from '../../utilities/assert';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import * as urls from '../../utilities/urls';
import { CertificationType, CertificationTypeSearch } from 'src/app/models/certification-type';

@Injectable({
    providedIn: 'root',
})
export class CertificationTypeService extends BaseCrudHttpService<CertificationTypeSearch, CertificationType> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SharedUrls.certificationTypes);
    }

    transformFn: (value: unknown) => CertificationType = (value: unknown) => plainToClass(CertificationType, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<CertificationTypeSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<CertificationTypeSearch>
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
