import { Injectable } from '@angular/core';
import { Action, createSelector, State, StateContext, StateToken } from '@ngxs/store';
import { INzTableSearch } from 'src/app/utilities/nz-table.adapter';

export interface SearchesStateModel {
    storedSearches: { [key: string]: INzTableSearch };
}

export class AddSearchState {
    static readonly type = '[Search State] Add Search';
    constructor(
        public searchName: string,
        public search: INzTableSearch
    ) {}
}

export class ClearSearchState {
    static readonly type = '[Search State] Clear Search';
    constructor(public exceptSearchNames?: string[]) {}
}

export class ClearSearchStateByName {
    static readonly type = '[Search State] Clear Search By Name';
    constructor(public searchName: string) {}
}

const SEARCHES_STATE_TOKEN = new StateToken<SearchesStateModel>('searches');

@State<SearchesStateModel>({
    name: SEARCHES_STATE_TOKEN,
    defaults: { storedSearches: {} },
})
@Injectable()
export class SearchesState {
    static search(searchName: string) {
        return createSelector([SearchesState], (state: SearchesStateModel) => {
            return state.storedSearches[searchName] || {};
        });
    }

    @Action(AddSearchState)
    addSearchState(ctx: StateContext<SearchesStateModel>, action: AddSearchState): void {
        const state = ctx.getState();
        const storedSearches = state.storedSearches;
        storedSearches[action.searchName] = action.search;
        ctx.patchState({ storedSearches });
    }

    @Action(ClearSearchState)
    clearSearchState(ctx: StateContext<SearchesStateModel>, action: ClearSearchState): void {
        const state = ctx.getState();
        // Remove all stored searches except the one specified by exceptSearchNames
        Object.keys(state.storedSearches).forEach(key => {
            if (action.exceptSearchNames && action.exceptSearchNames.includes(key)) {
                return; // Skip the search to keep
            }
            delete state.storedSearches[key];
        });
        ctx.patchState({ storedSearches: state.storedSearches });
    }

    @Action(ClearSearchStateByName)
    clearSearchStateByName(ctx: StateContext<SearchesStateModel>, action: ClearSearchStateByName): void {
        const state = ctx.getState();
        delete state.storedSearches[action.searchName];
        ctx.patchState({ storedSearches: state.storedSearches });
    }
}
