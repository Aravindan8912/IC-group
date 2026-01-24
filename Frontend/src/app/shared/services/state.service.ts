import { Injectable } from '@angular/core';
import { Observable, ReplaySubject, filter, take } from 'rxjs';
import { Select, Store } from '@ngxs/store';
import { CommonState, LoadStatesAction } from './common.state';
import { State } from '../../models/state';

@Injectable({
    providedIn: 'root',
})
export class StateService {
    private statesSubject = new ReplaySubject<State[]>(1);
    private hasLoaded = false;

    @Select(CommonState.states) states$!: Observable<State[]>;

    constructor(private store: Store) {
        this.states$
            .pipe(
                filter(states => states.length > 0),
                take(1)
            )
            .subscribe(states => {
                this.statesSubject.next(states);
                this.statesSubject.complete();
                this.hasLoaded = true;
            });
        this.store.dispatch(new LoadStatesAction());
    }

    getAll(): Observable<Array<State>> {
        return this.statesSubject.asObservable();
    }
}
