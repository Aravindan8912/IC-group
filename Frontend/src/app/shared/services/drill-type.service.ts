import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from './base.service';
import { Assert } from '../../utilities/assert';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import * as urls from '../../utilities/urls';
import { DrillType, DrillTypeSearch } from 'src/app/models/drill-record';

@Injectable({
    providedIn: 'root',
})
export class DrillTypeService extends BaseCrudHttpService<DrillTypeSearch, DrillType> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SharedUrls.drillTypes);
    }

    transformFn: (value: unknown) => DrillType = (value: unknown) => plainToClass(DrillType, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<DrillTypeSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<DrillTypeSearch>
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
