import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { plainToClass } from 'class-transformer';
import { Action, State as NgxsState, Selector, StateContext } from '@ngxs/store';
import * as urls from '../../utilities/urls';
import { State } from 'src/app/models/state';
import { Law } from 'src/app/models/law';
import { Resource } from 'src/app/models/resource';

export interface CommonStateModel {
    states: State[];
    laws: Law[];
    resources: Resource[];
}

export class LoadStatesAction {
    static readonly type = '[Common State] Load States';
}

export class LoadLawsAction {
    static readonly type = '[Common State] Load Laws';
}

export class UpdateLawAction {
    static readonly type = '[Common State] Update Law';
    constructor(public law: Law) {}
}

export class LoadResourcesAction {
    static readonly type = '[Common State] Load Resources';
}

export class UpdateResourceAction {
    static readonly type = '[Common State] Update Resource';
    constructor(public resource: Resource) {}
}

@NgxsState<CommonStateModel>({
    name: 'commonState',
    defaults: {
        states: [],
        laws: [],
        resources: [],
    },
})
@Injectable()
export class CommonState {
    constructor(private httpClient: HttpClient) {}

    @Selector()
    static states(state: CommonStateModel) {
        return state.states;
    }

    @Selector()
    static laws(state: CommonStateModel) {
        return state.laws;
    }

    @Selector()
    static resources(state: CommonStateModel) {
        return state.resources;
    }

    @Action(LoadStatesAction)
    loadStates(ctx: StateContext<CommonStateModel>) {
        const state = ctx.getState();
        if (state.states.length > 0) {
            // States are already loaded, return the current state
            return state.states;
        } else {
            // States not loaded, fetch from API
            return this.httpClient.get<Array<State>>(`${urls.SharedUrls.states}`).subscribe(states => {
                ctx.patchState({ states: states.map(state => plainToClass(State, state)) });
            });
        }
    }

    @Action(LoadLawsAction)
    loadLaws(ctx: StateContext<CommonStateModel>) {
        const state = ctx.getState();
        if (state.laws.length > 0) {
            // Laws are already loaded, return the current state
            return state.laws;
        } else {
            // Laws not loaded, fetch from API
            return this.httpClient.get<Array<Law>>(`${urls.SharedUrls.laws}`).subscribe(laws => {
                ctx.patchState({ laws: laws.map(law => plainToClass(Law, law)) });
            });
        }
    }

    @Action(UpdateLawAction)
    updateLaw(ctx: StateContext<CommonStateModel>, action: UpdateLawAction) {
        const state = ctx.getState();
        const foundLawIndex = state.laws.findIndex(l => l.id === action.law.id);
        if (foundLawIndex !== -1) {
            state.laws.splice(foundLawIndex, 1);
        }
        state.laws.push(action.law);
        ctx.patchState({ laws: state.laws });
    }

    @Action(LoadResourcesAction)
    loadResources(ctx: StateContext<CommonStateModel>) {
        const state = ctx.getState();
        if (state.resources.length > 0) {
            // Resources are already loaded, return the current state
            return state.resources;
        } else {
            // Resources not loaded, fetch from API
            return this.httpClient.get<Array<Resource>>(`${urls.SharedUrls.resources}`).subscribe(resources => {
                ctx.patchState({ resources: resources.map(resource => plainToClass(Resource, resource)) });
            });
        }
    }

    @Action(UpdateResourceAction)
    updateResource(ctx: StateContext<CommonStateModel>, action: UpdateResourceAction) {
        const state = ctx.getState();
        const foundResourceIndex = state.resources.findIndex(r => r.id === action.resource.id);
        if (foundResourceIndex !== -1) {
            state.resources.splice(foundResourceIndex, 1);
        }
        state.resources.push(action.resource);
        ctx.patchState({ resources: state.resources });
    }
}
