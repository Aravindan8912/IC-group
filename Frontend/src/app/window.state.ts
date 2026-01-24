import { Injectable } from '@angular/core';
import { Action, State, StateContext } from '@ngxs/store';

export interface WindowStateModel {
    isTablet: boolean;
}

export class UpdateWindowState {
    static readonly type = '[Window State] Update state';
    constructor(public windowState: WindowStateModel) {}
}

@State<WindowStateModel>({
    name: 'windowState',
    defaults: {
        isTablet: false,
    },
})
@Injectable()
export class WindowState {
    @Action(UpdateWindowState)
    updateAuthStatue(ctx: StateContext<WindowStateModel>, action: UpdateWindowState): void {
        ctx.setState(action.windowState);
    }
}
