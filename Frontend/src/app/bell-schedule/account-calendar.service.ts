import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { AccountCalendar, AccountCalendarSearch } from '../models/account-calendar';
import { Observable, map } from 'rxjs';

@Injectable()
export class AccountCalendarService extends BaseCrudHttpService<AccountCalendarSearch, AccountCalendar> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.AccountCalendarUrls.base);
    }

    transformFn: (value: unknown) => AccountCalendar = (value: unknown) => plainToClass(AccountCalendar, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<AccountCalendarSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<AccountCalendarSearch>
    ) => {
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        return qb;
    };

    save(calendar: AccountCalendar): Observable<AccountCalendar> {
        return this.httpClient.post<AccountCalendar>(`${urls.AccountCalendarUrls.base}/save`, calendar).pipe(map(d => this.transformFn(d)));
    }
}
