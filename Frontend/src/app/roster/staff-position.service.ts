import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { StaffPosition, StaffPositionSearch } from 'src/app/models/staff-position';
import { Observable, map } from 'rxjs';

@Injectable()
export class StaffPositionService extends BaseCrudHttpService<StaffPositionSearch, StaffPosition> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SharedUrls.staffPositions);
    }

    transformFn: (value: unknown) => StaffPosition = (value: unknown) => plainToClass(StaffPosition, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<StaffPositionSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<StaffPositionSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.STARTS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'spa.accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        return qb;
    };

    save(accountId: number, id: number, role: StaffPosition): Observable<StaffPosition> {
        return this.httpClient
            .put<StaffPosition>(`${urls.SharedUrls.staffPositions}/${accountId}/${id}`, role)
            .pipe(map(s => this.transformFn(s)));
    }

    import(accountId: number, roles: StaffPosition[]): Observable<StaffPosition[]> {
        return this.httpClient
            .post<StaffPosition[]>(`${urls.SharedUrls.staffPositions}/import/${accountId}`, { data: roles })
            .pipe(map(datas => datas.map(d => this.transformFn(d))));
    }

    deleteById(accountId: number, id: number, idByAccountId: number): Observable<any> {
        return this.httpClient.delete(`${urls.SharedUrls.staffPositions}/delete-by-id/${accountId}/${id}/${idByAccountId}`);
    }

    deleteAll(accountId: number): Observable<any> {
        return this.httpClient.delete(`${urls.SharedUrls.staffPositions}/delete-all/${accountId}`);
    }

    applyToAllSchools(accountId: number): Observable<any> {
        return this.httpClient.post(`${urls.SharedUrls.staffPositions}/apply-to-all-schools/${accountId}`, {});
    }

    getICGAllAtOnce(tableSearchSP: NzTableSearch<StaffPositionSearch> | null): Observable<NzTableData<StaffPosition>> {
        let url = `${urls.SharedUrls.staffPositions}/get-icg`;
        if (tableSearchSP) {
            const qb = RequestQueryBuilder.create();
            qb.sortBy({ field: tableSearchSP.sortField, order: tableSearchSP.sortDirection });
            if (tableSearchSP.search.records !== 'all') {
                qb.setFilter({
                    field: 'deletedDate',
                    operator: tableSearchSP.search.records === 'active' ? CondOperator.IS_NULL : CondOperator.NOT_NULL,
                });
            }
            if (Assert.isNotEmptyString(tableSearchSP.search.value)) {
                qb.setFilter({
                    field: tableSearchSP.search.field,
                    operator: tableSearchSP.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                    value: tableSearchSP.search.value.trim().toLowerCase(),
                });
            }
            url = `${url}?${qb.query()}`;
        }

        return this.httpClient
            .get<Array<StaffPosition>>(url)
            .pipe(map(datas => NzTableData.parseNonPagedResponse(datas, this.transformFn)));
    }

    mergeStaffPositions(staffPositionsICG: StaffPosition[], staffPositionsCustom: StaffPosition[]): StaffPosition[] {
        let staffPositions = staffPositionsICG.concat(staffPositionsCustom);

        // remove duplicates from staffPositions by id and idByAccountId
        const uniqueStaffPositions = new Map<string, StaffPosition>();
        staffPositions.forEach(sp => {
            const key = `${sp.id}-${sp.idByAccountId || 0}`;
            if (!uniqueStaffPositions.has(key)) {
                uniqueStaffPositions.set(key, sp);
            }
        });
        staffPositions = Array.from(uniqueStaffPositions.values());

        // sort staff positions by id and idByAccountId
        staffPositions.sort((a, b) => {
            if (a.id === b.id) {
                // idByAccountId can be null
                if (a.idByAccountId === null && b.idByAccountId === null) {
                    return 0;
                }
                if (a.idByAccountId === null) {
                    return -1;
                }
                if (b.idByAccountId === null) {
                    return 1;
                }
                // sort by idByAccountId
                return a.idByAccountId - b.idByAccountId;
            }
            // sort by id
            return a.id - b.id;
        });
        return staffPositions;
    }
}
