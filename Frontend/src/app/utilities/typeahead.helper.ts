// typeahead-helper.ts
import { Observable, Subject } from 'rxjs';
import { debounceTime, switchMap } from 'rxjs/operators';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { ISearch, NzTableData, NzTableSearch } from './nz-table.adapter';

export class TypeaheadHelper<T, TSearch extends ISearch, TService extends BaseCrudHttpService<TSearch, T>> {
    private searchSubject = new Subject<NzTableSearch<TSearch>>();
    private results$: Observable<NzTableData<T>>;

    constructor(private searchService: TService) {
        this.results$ = this.searchSubject.pipe(
            debounceTime(500),
            switchMap(query => this.searchService.getAll(query))
        );
    }

    search(query: NzTableSearch<TSearch>): void {
        this.searchSubject.next(query);
    }

    getResults(): Observable<NzTableData<T>> {
        return this.results$;
    }

    unsubscribe(): void {
        this.searchSubject.complete();
    }
}
