import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import { EmergencyEventLog, EmergencyEventLogSearch } from '../models/emergency-event-log';
import * as urls from '../utilities/urls';

@Injectable()
export class EmergencyEventLogService extends BaseCrudHttpService<EmergencyEventLogSearch, EmergencyEventLog> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.EmergencyEventLogUrls.base);
    }

    transformFn: (value: unknown) => EmergencyEventLog = (value: unknown) => plainToClass(EmergencyEventLog, value);

    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<EmergencyEventLogSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<EmergencyEventLogSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: 'event',
                operator: CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }

        if (Assert.isPositiveNumber(tableSearch.search.eventId)) {
            qb.setFilter({ field: 'eventId', operator: CondOperator.EQUALS, value: tableSearch.search.eventId });
        }

        if (tableSearch.search.dateFrom) {
            qb.setFilter({
                field: 'date',
                operator: CondOperator.GREATER_THAN_EQUALS,
                value: tableSearch.search.dateFrom.toISOString().split('T')[0],
            });
        }

        if (tableSearch.search.dateTo) {
            qb.setFilter({
                field: 'date',
                operator: CondOperator.LOWER_THAN_EQUALS,
                value: tableSearch.search.dateTo.toISOString().split('T')[0],
            });
        }

        return qb;
    };
}
