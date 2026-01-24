import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { DrillRecord, DrillRecordSearch } from 'src/app/models/drill-record';
import { IFilePathDto } from '../models/file';
import { Observable } from 'rxjs';

@Injectable()
export class DrillRecordService extends BaseCrudHttpService<DrillRecordSearch, DrillRecord> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.DrillRecordUrls.base);
    }

    transformFn: (value: unknown) => DrillRecord = (value: unknown) => plainToClass(DrillRecord, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<DrillRecordSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<DrillRecordSearch>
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
        if (Assert.isDateRange(tableSearch.search.completedDateRange)) {
            qb.setFilter({
                field: 'completedDate',
                operator: CondOperator.BETWEEN,
                value: [tableSearch.search.completedDateRange[0].toISOString(), tableSearch.search.completedDateRange[1].toISOString()],
            });
        }
        return qb;
    };

    deleteAttachmentFile(filePath: IFilePathDto): Observable<boolean> {
        return this.httpClient.post<boolean>(`${urls.DrillRecordUrls.deleteAtachment}`, filePath);
    }

    getAttachmentFile(filePath: IFilePathDto): Observable<IFilePathDto> {
        return this.httpClient.post<IFilePathDto>(`${urls.DrillRecordUrls.getAttachment}`, filePath);
    }
}
