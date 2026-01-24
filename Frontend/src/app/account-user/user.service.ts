import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { User, UserSearch } from '../models/user';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Observable, map } from 'rxjs';

@Injectable()
export class UserService extends BaseCrudHttpService<UserSearch, User> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.UserUrls.base);
    }

    transformFn: (value: unknown) => User = (value: unknown) => plainToClass(User, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<UserSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<UserSearch>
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

    getProfile(): Observable<User> {
        return this.httpClient.get<User>(`${urls.UserUrls.base}/my-profile`).pipe(map(u => this.transformFn(u)));
    }

    updateProfile(user: User): Observable<User> {
        return this.httpClient.patch<User>(`${urls.UserUrls.base}/my-profile`, user).pipe(map(u => this.transformFn(u)));
    }

    searchUser(tableSearch: NzTableSearch<UserSearch>, clientId?: number): Observable<NzTableData<User>> {
        const qb = RequestQueryBuilder.create();
        qb.sortBy({ field: tableSearch.sortField, order: tableSearch.sortDirection });
        const qs = this.getQueryBuilderFn(qb, tableSearch);

        let url = `${urls.UserUrls.base}/search-user?${qs.query()}`;
        if (clientId) {
            url += `&clientId=${clientId}`;
        }

        return this.httpClient.get<Array<User>>(url).pipe(map(datas => NzTableData.parseNonPagedResponse(datas, this.transformFn)));
    }
}
