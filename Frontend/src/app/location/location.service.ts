import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Location, LocationSearch } from 'src/app/models/location';
import { Observable, map } from 'rxjs';

@Injectable()
export class LocationService extends BaseCrudHttpService<LocationSearch, Location> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.LocationUrls.base);
    }

    transformFn: (value: unknown) => Location = (value: unknown) => plainToClass(Location, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<LocationSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<LocationSearch>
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
        return qb;
    };

    validate(accounts: Location[]): Observable<Location[]> {
        return this.httpClient
            .post<Location[]>(`${urls.LocationUrls.base}/validate`, accounts)
            .pipe(map(validatedLocations => validatedLocations.map(vau => plainToClass(Location, vau))));
    }

    import(accounts: Location[]): Observable<Location[]> {
        return this.httpClient
            .post<Location[]>(`${urls.LocationUrls.base}/import`, accounts)
            .pipe(map(importedLocations => importedLocations.map(iau => plainToClass(Location, iau))));
    }
}
