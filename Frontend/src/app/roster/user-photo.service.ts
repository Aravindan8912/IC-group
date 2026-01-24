import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { UserPhoto, UserPhotoSearch } from '../models/user-photo';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Observable } from 'rxjs';

@Injectable()
export class UserPhotoService extends BaseCrudHttpService<UserPhotoSearch, UserPhoto> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.UserPhotosUrls.base);
    }

    transformFn: (value: unknown) => UserPhoto = (value: unknown) => plainToClass(UserPhoto, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<UserPhotoSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<UserPhotoSearch>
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
        if (Assert.isPositiveNumber(tableSearch.search.userId)) {
            qb.setFilter({ field: 'userId', operator: CondOperator.EQUALS, value: tableSearch.search.userId });
        }
        return qb;
    };

    autoLinkUserPhotos(accountId: number): Observable<void> {
        return this.httpClient.post<void>(`${urls.UserPhotosUrls.base}/auto-link-user-photos/${accountId}`, {});
    }
}
