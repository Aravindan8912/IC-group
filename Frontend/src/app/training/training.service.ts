import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Training, TrainingParticipant, TrainingSearch } from 'src/app/models/training';
import { IFilePathDto } from '../models/file';
import { Observable, map } from 'rxjs';

@Injectable()
export class TrainingService extends BaseCrudHttpService<TrainingSearch, Training> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.TrainingUrls.base);
    }

    transformFn: (value: unknown) => Training = (value: unknown) => plainToClass(Training, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<TrainingSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<TrainingSearch>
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
        } else if (Assert.isPositiveNumber(tableSearch.search.parentAccountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.parentAccountId });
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

    associateParticipants(participants: TrainingParticipant[]): Observable<TrainingParticipant[]> {
        return this.httpClient
            .post<TrainingParticipant[]>(`${urls.TrainingUrls.associateParticipants}`, participants)
            .pipe(map(datas => datas.map(d => plainToClass(TrainingParticipant, d))));
    }

    deleteAttachmentFile(filePath: IFilePathDto): Observable<boolean> {
        return this.httpClient.post<boolean>(`${urls.TrainingUrls.deleteAtachment}`, filePath);
    }

    getAttachmentFile(filePath: IFilePathDto): Observable<IFilePathDto> {
        return this.httpClient.post<IFilePathDto>(`${urls.TrainingUrls.getAttachment}`, filePath);
    }
}
