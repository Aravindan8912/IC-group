import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { Observable } from 'rxjs';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { AccountUserType } from '../models/types/account-user.type';

@Injectable()
export class ICGroupTeamService extends BaseCrudHttpService<AccountUserSearch, AccountUser> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.ICGroupTeamUrls.base);
    }

    transformFn: (value: unknown) => AccountUser = (value: unknown) => plainToClass(AccountUser, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<AccountUserSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<AccountUserSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isNotEmptyArray(tableSearch.search.roles)) {
            qb.setFilter({ field: 'roleId', operator: CondOperator.IN, value: tableSearch.search.roles });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        if (Assert.isPositiveNumber(tableSearch.search.userId)) {
            qb.setFilter({ field: 'userId', operator: CondOperator.EQUALS, value: tableSearch.search.userId });
        }
        return qb;
    };

    transfer(value: AccountUserType): Observable<AccountUser> {
        return this.httpClient.post<AccountUser>(`${urls.ICGroupTeamUrls.base}/transfer`, value);
    }
}
