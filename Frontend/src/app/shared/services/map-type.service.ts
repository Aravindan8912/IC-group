import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from './base.service';
import { Assert } from '../../utilities/assert';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import * as urls from '../../utilities/urls';
import { MapType, MapTypeSearch } from 'src/app/models/map';

@Injectable({
    providedIn: 'root',
})
export class MapTypeService extends BaseCrudHttpService<MapTypeSearch, MapType> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SharedUrls.mapTypes);
    }

    transformFn: (value: unknown) => MapType = (value: unknown) => plainToClass(MapType, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<MapTypeSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<MapTypeSearch>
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
