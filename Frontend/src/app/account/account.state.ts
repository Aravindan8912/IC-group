import { Injectable } from '@angular/core';
import { OnboardingStatus, defaultOnboardingStatus } from '../models/types/onboarding-status.type';
import { Action, State, StateContext } from '@ngxs/store';
import { DisplayTerms, defaultDisplayTerms } from '../models/types/display-terms.type';

export interface AccountStateModel {
    onboardingStatus: OnboardingStatus;
    displayTerms: DisplayTerms;
}

export class UpdateOnboardingStatusState {
    static readonly type = '[Account State] Update onboarding status state';
    constructor(public onboardingStatus: OnboardingStatus) {}
}

export class UpdateDisplayTermsState {
    static readonly type = '[Account State] Update display terms state';
    constructor(public displayTerms: DisplayTerms) {}
}

export class UpdateClientOnboardingStatusState {
    static readonly type = '[Client State] Update onboarding status state';
    constructor(public onboardingStatus: OnboardingStatus) {}
}

@State<AccountStateModel>({
    name: 'accountState',
    defaults: {
        onboardingStatus: Object.assign({}, defaultOnboardingStatus),
        displayTerms: Object.assign({}, defaultDisplayTerms),
    },
})
@Injectable()
export class AccountState {
    @Action(UpdateOnboardingStatusState)
    updateOnboardingStatusState(ctx: StateContext<AccountStateModel>, action: UpdateOnboardingStatusState): void {
        ctx.patchState({
            onboardingStatus: action.onboardingStatus,
        });
    }

    @Action(UpdateDisplayTermsState)
    updateDisplayTermsState(ctx: StateContext<AccountStateModel>, action: UpdateDisplayTermsState): void {
        ctx.patchState({
            displayTerms: action.displayTerms,
        });
    }
}

@State<AccountStateModel>({
    name: 'clientState',
    defaults: {
        onboardingStatus: Object.assign({}, defaultOnboardingStatus),
        displayTerms: Object.assign({}, defaultDisplayTerms),
    },
})
@Injectable()
export class ClientState {
    @Action(UpdateClientOnboardingStatusState)
    updateClientOnboardingStatusState(ctx: StateContext<AccountStateModel>, action: UpdateOnboardingStatusState): void {
        ctx.patchState({
            onboardingStatus: action.onboardingStatus,
        });
    }
}
