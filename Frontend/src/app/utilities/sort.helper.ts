import { NzTableSortFn } from 'ng-zorro-antd/table';

export class SortHelper<T extends Object> {
    private sorters: Map<keyof T, NzTableSortFn<T>> = new Map<keyof T, NzTableSortFn<T>>();
    private defaultSortFn: NzTableSortFn<T> = (a, b) => (a || '').toString().localeCompare((b || '').toString());

    addSorter(key: keyof T, sortFn: NzTableSortFn<T>): void {
        this.sorters.set(key, sortFn);
    }

    getSortFn(key: keyof T): NzTableSortFn<T> {
        return this.sorters.get(key) || this.defaultSortFn;
    }
}
