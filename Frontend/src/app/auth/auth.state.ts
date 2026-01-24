import { Injectable } from '@angular/core';
import { Action, State, StateContext } from '@ngxs/store';

export interface AuthStateModel {
    isLoggedIn: boolean;
    displayName: string;
}

export class UpdateLoggedInState {
    static readonly type = '[Auth State] Update logged in state';
    constructor(public isLoggedIn: boolean = false) {}
}

export class UpdateDisplayName {
    static readonly type = '[Auth State] Update display name';
    constructor(public displayName: string) {}
}

@State<AuthStateModel>({
    name: 'authState',
    defaults: {
        isLoggedIn: false,
        displayName: '',
    },
})
@Injectable()
export class AuthState {
    @Action(UpdateLoggedInState)
    updateLoggedInState(ctx: StateContext<AuthStateModel>, action: UpdateLoggedInState): void {
        ctx.patchState({ isLoggedIn: action.isLoggedIn });
    }

    @Action(UpdateDisplayName)
    updateDisplayName(ctx: StateContext<AuthStateModel>, action: UpdateDisplayName): void {
        ctx.patchState({
            displayName: action.displayName,
        });
    }
}
