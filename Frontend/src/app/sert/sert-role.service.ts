import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { SertRole, SertRoleSearch } from 'src/app/models/sert-role';
import { Observable, map } from 'rxjs';

@Injectable()
export class SertRoleService extends BaseCrudHttpService<SertRoleSearch, SertRole> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SertRoleUrls.base);
    }

    transformFn: (value: unknown) => SertRole = (value: unknown) => plainToClass(SertRole, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<SertRoleSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<SertRoleSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.STARTS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'sra.accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        return qb;
    };

    save(accountId: number, id: number, sertRole: SertRole): Observable<SertRole> {
        return this.httpClient.put<SertRole>(`${urls.SertRoleUrls.base}/${accountId}/${id}`, sertRole).pipe(map(s => this.transformFn(s)));
    }

    import(accountId: number, roles: SertRole[]): Observable<SertRole[]> {
        return this.httpClient
            .post<SertRole[]>(`${urls.SertRoleUrls.base}/import/${accountId}`, { data: roles })
            .pipe(map(datas => datas.map(d => this.transformFn(d))));
    }

    deleteById(accountId: number, id: number): Observable<any> {
        return this.httpClient.delete(`${urls.SertRoleUrls.base}/delete-by-id/${accountId}/${id}`);
    }

    deleteAll(accountId: number): Observable<any> {
        return this.httpClient.delete(`${urls.SertRoleUrls.base}/delete-all/${accountId}`);
    }

    applyToAllSchools(accountId: number): Observable<any> {
        return this.httpClient.post(`${urls.SertRoleUrls.base}/apply-to-all-schools/${accountId}`, {});
    }
}
