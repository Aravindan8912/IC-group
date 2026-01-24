import { QuerySortOperator } from '@dataui/crud-request';
import { Assert } from './assert';

export interface ISearch {
    fieldList: { [key: string]: string };
    field: unknown;
    value: string;
    isLetterSearch: boolean;
    records: string;
}

export interface INzTableSearch {
    search: ISearch;
    sortField: string;
    sortDirection: QuerySortOperator;
    pageSize: number;
    pageIndex: number;
}

export class NzTableSearch<TSearch extends ISearch> implements INzTableSearch {
    search: TSearch;
    sortField: string;
    sortDirection: QuerySortOperator = 'ASC';
    pageSize = 25;
    pageIndex = 1;

    constructor(search: TSearch, sortField: string, sortDirection: QuerySortOperator = 'ASC', pageSize = 25) {
        this.search = search;
        this.sortField = sortField;
        this.sortDirection = sortDirection;
        this.pageSize = pageSize;
    }

    setSort(field: string | undefined, direction: string | undefined | null): void {
        this.sortField = field || this.sortField;
        this.sortDirection = direction === 'descend' ? 'DESC' : 'ASC';
    }
}

export class NzTableData<T> {
    total = 0;
    currentPage = 0;
    pageCount = 0;
    data: T[] = [];

    get hasMorePages(): boolean {
        return this.currentPage < this.pageCount;
    }

    static parsePagedResponse<T>(response: any, transFormItemFn: (item: any) => T): NzTableData<T> {
        const tableData = new NzTableData<T>();
        tableData.data = Assert.isNotEmptyArray(response.data) ? response.data.map((item: any) => transFormItemFn(item)) : [];
        tableData.total = response.total;
        tableData.currentPage = response.page;
        tableData.pageCount = response.pageCount;
        return tableData;
    }

    static parseNonPagedResponse<T>(response: any, transFormItemFn: (item: any) => T): NzTableData<T> {
        const tableData = new NzTableData<T>();
        tableData.data = Assert.isNotEmptyArray(response) ? response.map((item: any) => transFormItemFn(item)) : [];
        tableData.total = tableData.data.length;
        tableData.currentPage = tableData.total > 0 ? 1 : 0;
        tableData.pageCount = tableData.total > 0 ? 1 : 0;
        return tableData;
    }

    static create<T>(data: T[]): NzTableData<T> {
        const tableData = new NzTableData<T>();
        tableData.data = data;
        tableData.total = data.length;
        tableData.currentPage = tableData.total > 0 ? 1 : 0;
        tableData.pageCount = tableData.total > 0 ? 1 : 0;
        return tableData;
    }

    static clone<T, TNew>(tableData: NzTableData<T>, transformItemNewFn: (item: T) => TNew): NzTableData<TNew> {
        const tableDataNew = new NzTableData<TNew>();
        tableDataNew.data = tableData.data.map(d => transformItemNewFn(d));
        tableDataNew.total = tableData.total;
        tableDataNew.currentPage = tableData.currentPage;
        tableDataNew.pageCount = tableData.pageCount;
        return tableDataNew;
    }
}
