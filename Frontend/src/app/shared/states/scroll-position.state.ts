import { Injectable } from '@angular/core';
import { Action, createSelector, State, StateContext, StateToken } from '@ngxs/store';

export interface ScrollPositionStateModel {
    positions: { [key: string]: [number, number] };
}

export class SaveScrollPosition {
    static readonly type = '[Scroll Position] Save Position';
    constructor(
        public key: string,
        public position: [number, number]
    ) {}
}

export class ClearScrollPosition {
    static readonly type = '[Scroll Position] Clear Position';
    constructor(public key: string) {}
}

export class ClearAllScrollPositions {
    static readonly type = '[Scroll Position] Clear All Positions';
}

const SCROLL_POSITION_STATE_TOKEN = new StateToken<ScrollPositionStateModel>('scrollPositions');

@State<ScrollPositionStateModel>({
    name: SCROLL_POSITION_STATE_TOKEN,
    defaults: { positions: {} },
})
@Injectable()
export class ScrollPositionState {
    static position(key: string) {
        return createSelector([ScrollPositionState], (state: ScrollPositionStateModel) => {
            return state.positions[key] || null;
        });
    }

    @Action(SaveScrollPosition)
    saveScrollPosition(ctx: StateContext<ScrollPositionStateModel>, action: SaveScrollPosition): void {
        const state = ctx.getState();
        const positions = { ...state.positions };
        positions[action.key] = action.position;
        ctx.patchState({ positions });
    }

    @Action(ClearScrollPosition)
    clearScrollPosition(ctx: StateContext<ScrollPositionStateModel>, action: ClearScrollPosition): void {
        const state = ctx.getState();
        const positions = { ...state.positions };
        delete positions[action.key];
        ctx.patchState({ positions });
    }

    @Action(ClearAllScrollPositions)
    clearAllScrollPositions(ctx: StateContext<ScrollPositionStateModel>): void {
        ctx.patchState({ positions: {} });
    }
}
