import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { BellSchedule, BellScheduleSearch } from 'src/app/models/bell-schedule';
import { Observable } from 'rxjs';

@Injectable()
export class BellScheduleService extends BaseCrudHttpService<BellScheduleSearch, BellSchedule> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.BellScheduleUrls.base);
    }

    transformFn: (value: unknown) => BellSchedule = (value: unknown) => plainToClass(BellSchedule, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<BellScheduleSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<BellScheduleSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        return qb;
    };

    save(bellSchedules: BellSchedule[]): Observable<BellSchedule[]> {
        return this.httpClient.post<BellSchedule[]>(`${urls.BellScheduleUrls.base}/save`, bellSchedules);
    }
}
