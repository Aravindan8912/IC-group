import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { SafetyCommitteeMinute, SafetyCommitteeMinuteSearch } from 'src/app/models/safety-committee-minute';
import { Observable } from 'rxjs';
import { IFilePathDto } from '../models/file';

@Injectable()
export class SafetyCommitteeMinuteService extends BaseCrudHttpService<SafetyCommitteeMinuteSearch, SafetyCommitteeMinute> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SafetyCommitteeMinuteUrls.base);
    }

    transformFn: (value: unknown) => SafetyCommitteeMinute = (value: unknown) => plainToClass(SafetyCommitteeMinute, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<SafetyCommitteeMinuteSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<SafetyCommitteeMinuteSearch>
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
        if (Assert.isDateRange(tableSearch.search.meetingDateRange)) {
            qb.setFilter({
                field: 'meetingDate',
                operator: CondOperator.BETWEEN,
                value: [tableSearch.search.meetingDateRange[0].toISOString(), tableSearch.search.meetingDateRange[1].toISOString()],
            });
        }
        return qb;
    };

    deleteMinuteFile(filePath: IFilePathDto): Observable<boolean> {
        return this.httpClient.post<boolean>(`${urls.SafetyCommitteeMinuteUrls.deleteMinute}`, filePath);
    }

    getMinuteFile(filePath: IFilePathDto): Observable<IFilePathDto> {
        return this.httpClient.post<IFilePathDto>(`${urls.SafetyCommitteeMinuteUrls.getMinute}`, filePath);
    }
}
