import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from './base.service';
import { Assert } from '../../utilities/assert';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import * as urls from '../../utilities/urls';
import { StaffType, StaffTypeSearch } from 'src/app/models/staff-type';

@Injectable({
    providedIn: 'root',
})
export class StaffTypeService extends BaseCrudHttpService<StaffTypeSearch, StaffType> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SharedUrls.staffTypes);
    }

    transformFn: (value: unknown) => StaffType = (value: unknown) => plainToClass(StaffType, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<StaffTypeSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<StaffTypeSearch>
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
