import { HttpClient } from '@angular/common/http';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { map, Observable } from 'rxjs';
import { ISearch, NzTableData, NzTableSearch } from 'src/app/utilities/nz-table.adapter';

export abstract class BaseCrudHttpService<TSearch extends ISearch, T> {
    abstract transformFn: (value: unknown) => T;
    abstract getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<TSearch>) => RequestQueryBuilder;

    constructor(
        private httpClientService: HttpClient,
        private baseUrl: string
    ) {}

    getAllAtOnce(tableSearch: NzTableSearch<TSearch> | null = null): Observable<NzTableData<T>> {
        let url = `${this.baseUrl}`;
        if (tableSearch) {
            const qb = RequestQueryBuilder.create();
            qb.sortBy({ field: tableSearch.sortField, order: tableSearch.sortDirection });
            if (tableSearch.search.records !== 'all') {
                qb.setFilter({
                    field: 'deletedDate',
                    operator: tableSearch.search.records === 'active' ? CondOperator.IS_NULL : CondOperator.NOT_NULL,
                });
            }
            const qs = this.getQueryBuilderFn(qb, tableSearch);
            url = `${this.baseUrl}?${qs.query()}`;
        }

        return this.httpClientService.get<Array<T>>(url).pipe(map(datas => NzTableData.parseNonPagedResponse(datas, this.transformFn)));
    }

    getAll(tableSearch: NzTableSearch<TSearch>): Observable<NzTableData<T>> {
        const qb = RequestQueryBuilder.create();
        qb.setLimit(tableSearch.pageSize)
            .setPage(tableSearch.pageIndex)
            .sortBy({ field: tableSearch.sortField, order: tableSearch.sortDirection });
        if (tableSearch.search.records !== 'all') {
            qb.setFilter({
                field: 'deletedDate',
                operator: tableSearch.search.records === 'active' ? CondOperator.IS_NULL : CondOperator.NOT_NULL,
            });
        }
        const qs = this.getQueryBuilderFn(qb, tableSearch);

        return this.httpClientService
            .get<Array<T>>(`${this.baseUrl}?${qs.query()}`)
            .pipe(map(datas => NzTableData.parsePagedResponse(datas, this.transformFn)));
    }

    create(value: T): Observable<T> {
        return this.httpClientService.post<T>(`${this.baseUrl}`, value).pipe(map(data => this.transformFn(data)));
    }

    update(id: number, value: T): Observable<T> {
        return this.httpClientService.put<T>(`${this.baseUrl}/${id}`, value).pipe(map(data => this.transformFn(data)));
    }

    get(id: number): Observable<T> {
        return this.httpClientService.get<T>(`${this.baseUrl}/${id}`).pipe(map(data => this.transformFn(data)));
    }

    delete(id: number): Observable<boolean> {
        return this.httpClientService.delete<boolean>(`${this.baseUrl}/${id}`);
    }

    restore(id: number): Observable<boolean> {
        return this.httpClientService.patch<boolean>(`${this.baseUrl}/${id}`, {});
    }
}
