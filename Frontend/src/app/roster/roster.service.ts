/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { Observable, map } from 'rxjs';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { AccountUserType } from '../models/types/account-user.type';
import { IFilePathDto } from '../models/file';

@Injectable()
export class RosterService extends BaseCrudHttpService<AccountUserSearch, AccountUser> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.RosterUrls.base);
    }

    transformFn: (value: unknown) => AccountUser = (value: unknown) => plainToClass(AccountUser, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<AccountUserSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<AccountUserSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.STARTS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isNotEmptyArray(tableSearch.search.roles)) {
            qb.setFilter({ field: 'roleId', operator: CondOperator.IN, value: tableSearch.search.roles });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        if (Assert.isPositiveNumber(tableSearch.search.parentAccountId)) {
            qb.setFilter({ field: 'a.parentAccountId', operator: CondOperator.EQUALS, value: tableSearch.search.parentAccountId });
        }
        if (Assert.isPositiveNumber(tableSearch.search.userId)) {
            qb.setFilter({ field: 'userId', operator: CondOperator.EQUALS, value: tableSearch.search.userId });
        }
        if (Assert.isNotEmptyArray(tableSearch.search.userIds)) {
            qb.setFilter({ field: 'userId', operator: CondOperator.IN, value: tableSearch.search.userIds });
        }
        return qb;
    };

    getSimilarOnces(search: NzTableSearch<AccountUserSearch>): Observable<NzTableData<AccountUser>> {
        const qb = this.getQueryBuilderFn(RequestQueryBuilder.create(), search);
        const query = qb.query();
        return this.httpClient
            .get<NzTableData<AccountUser>>(`${urls.RosterUrls.base}/similar-onces?${query}`)
            .pipe(map(result => NzTableData.parseNonPagedResponse(result, this.transformFn)));
    }

    getById(accountId: number, userId: number, includeDeleted = false): Observable<AccountUser> {
        const params = includeDeleted ? '?includeDeleted=1' : '';
        return this.httpClient
            .get<AccountUser>(`${urls.RosterUrls.base}/${accountId}/${userId}${params}`)
            .pipe(map(data => plainToClass(AccountUser, data)));
    }

    updateById(accountId: number, userId: number, accountUser: AccountUser): Observable<AccountUser> {
        return this.httpClient
            .put<AccountUser>(`${urls.RosterUrls.base}/${accountId}/${userId}`, accountUser)
            .pipe(map(data => plainToClass(AccountUser, data)));
    }

    deleteById(accountId: number, userId: number): Observable<boolean> {
        return this.httpClient.delete<boolean>(`${urls.RosterUrls.base}/${accountId}/${userId}`);
    }

    restoreById(accountId: number, userId: number): Observable<boolean> {
        return this.httpClient.patch<boolean>(`${urls.RosterUrls.base}/${accountId}/${userId}`, {});
    }

    transfer(value: AccountUserType): Observable<AccountUser> {
        return this.httpClient.post<AccountUser>(`${urls.RosterUrls.base}/transfer`, value);
    }

    validate(accounts: AccountUser[]): Observable<AccountUser[]> {
        return this.httpClient
            .post<AccountUser[]>(`${urls.RosterUrls.base}/validate`, accounts)
            .pipe(map(validatedAccountUsers => validatedAccountUsers.map(vau => plainToClass(AccountUser, vau))));
    }

    import(accountUsers: AccountUser[]): Observable<AccountUser[]> {
        accountUsers.forEach(au => {
            if (au.user.recommendedAction === 'Review' && au.user.selectedAction === 'Update') {
                au.user.id = au.user.recommendedId;
                au.userId = au.user.recommendedId;
            }
            if (au.user.selectedAction === 'Insert' && Assert.isNotEmptyArray(au.user.possibleAction)) {
                delete (au as any).userId;
                delete (au.user as any).id;
            }
        });
        this.stripNullFields(accountUsers);
        return this.httpClient
            .post<AccountUser[]>(`${urls.RosterUrls.base}/import`, accountUsers)
            .pipe(map(importedAccountUsers => importedAccountUsers.map(iau => plainToClass(AccountUser, iau))));
    }

    deleteCertificationFile(filePath: IFilePathDto): Observable<boolean> {
        return this.httpClient.post<boolean>(`${urls.RosterUrls.deleteCertification}`, filePath);
    }

    getCertificationFile(filePath: IFilePathDto): Observable<IFilePathDto> {
        return this.httpClient.post<IFilePathDto>(`${urls.RosterUrls.getCertification}`, filePath);
    }

    private stripNullFields(accountUsers: AccountUser[]): void {
        accountUsers.forEach(au => {
            delete (au as any).photos;
            if (!au.staffTypeId) {
                delete (au as any).staffTypeId;
                delete (au as any).staffType;
            }
            if (!au.staffPositionId) {
                delete (au as any).staffPositionId;
                delete (au as any).staffPosition;
            }
            if (!au.staffPositionAccountId) {
                delete (au as any).staffPositionAccountId;
                delete (au as any).staffPositionAccount;
            }
            if (Assert.isEmptyString(au.specificRole)) {
                delete (au as any).specificRole;
            }
            Object.keys(au.customData).forEach(key => {
                if (Assert.isEmptyString((au as any).customData[key])) {
                    delete (au as any).customData[key];
                }
            });
            if (Object.keys(au.customData).length === 0) {
                delete (au as any).customData;
            }
        });
    }
}
