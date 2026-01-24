import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { StaffRole, StaffRoleSearch } from 'src/app/models/staff-role';
import { Observable, map } from 'rxjs';

@Injectable()
export class StaffRoleService extends BaseCrudHttpService<StaffRoleSearch, StaffRole> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.StaffRoleUrls.base);
    }

    transformFn: (value: unknown) => StaffRole = (value: unknown) => plainToClass(StaffRole, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<StaffRoleSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<StaffRoleSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'sra.accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        return qb;
    };

    save(accountId: number, id: number, role: StaffRole): Observable<StaffRole> {
        return this.httpClient.put<StaffRole>(`${urls.StaffRoleUrls.base}/${accountId}/${id}`, role).pipe(map(s => this.transformFn(s)));
    }

    import(accountId: number, roles: StaffRole[]): Observable<StaffRole[]> {
        return this.httpClient
            .post<StaffRole[]>(`${urls.StaffRoleUrls.base}/import/${accountId}`, { data: roles })
            .pipe(map(datas => datas.map(d => this.transformFn(d))));
    }

    deleteById(accountId: number, id: number): Observable<any> {
        return this.httpClient.delete(`${urls.StaffRoleUrls.base}/delete-by-id/${accountId}/${id}`);
    }

    deleteAll(accountId: number): Observable<any> {
        return this.httpClient.delete(`${urls.StaffRoleUrls.base}/delete-all/${accountId}`);
    }
}
