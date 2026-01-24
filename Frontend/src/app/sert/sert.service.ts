import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Sert, SertSearch } from 'src/app/models/sert';
import { Observable, map } from 'rxjs';

@Injectable()
export class SertService extends BaseCrudHttpService<SertSearch, Sert> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SertUrls.base);
    }

    transformFn: (value: unknown) => Sert = (value: unknown) => plainToClass(Sert, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<SertSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<SertSearch>
    ) => {
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        return qb;
    };

    save(accountId: number, id: number, sert: Sert): Observable<Sert> {
        return this.httpClient.put<Sert>(`${urls.SertUrls.base}/${accountId}/${id}`, sert).pipe(map(s => this.transformFn(s)));
    }

    autoGenerateTeam(accountId: number): Observable<Sert> {
        return this.httpClient.put<Sert>(`${urls.SertUrls.base}/auto-generate-team/${accountId}`, {}).pipe(map(s => this.transformFn(s)));
    }
}
