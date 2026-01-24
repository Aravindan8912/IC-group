import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Signal, SignalSearch } from 'src/app/models/signal';
import { Observable, map } from 'rxjs';

@Injectable()
export class SignalService extends BaseCrudHttpService<SignalSearch, Signal> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SignalUrls.base);
    }

    transformFn: (value: unknown) => Signal = (value: unknown) => plainToClass(Signal, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<SignalSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<SignalSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.STARTS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'sa.accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        return qb;
    };

    save(accountId: number, id: number, signal: Signal): Observable<Signal> {
        return this.httpClient.put<Signal>(`${urls.SignalUrls.base}/${accountId}/${id}`, signal).pipe(map(s => this.transformFn(s)));
    }

    import(accountId: number, roles: Signal[]): Observable<Signal[]> {
        return this.httpClient
            .post<Signal[]>(`${urls.SignalUrls.base}/import/${accountId}`, { data: roles })
            .pipe(map(datas => datas.map(d => this.transformFn(d))));
    }

    deleteById(accountId: number, id: number, idByAccountId: number): Observable<any> {
        return this.httpClient.delete(`${urls.SignalUrls.base}/delete-by-id/${accountId}/${id}/${idByAccountId}`);
    }

    deleteAll(accountId: number): Observable<any> {
        return this.httpClient.delete(`${urls.SignalUrls.base}/delete-all/${accountId}`);
    }

    applyToAllSchools(accountId: number): Observable<any> {
        return this.httpClient.post(`${urls.SignalUrls.base}/apply-to-all-schools/${accountId}`, {});
    }
}
