import { Component, Input, OnInit } from '@angular/core';
import { OnboardingStatus, OnboardingStatusKey } from '../models/types/onboarding-status.type';
import { Store } from '@ngxs/store';
import { AccountService } from './account.service';
import { UpdateClientOnboardingStatusState, UpdateOnboardingStatusState } from './account.state';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    selector: 'app-mark-as-complete',
    templateUrl: './mark-as-complete.component.html',
})
export class MarkAsCompleteComponent implements OnInit {
    @Input() accountType: 'client' | 'school' = 'school';
    @Input() accountId!: number;
    @Input() key!: OnboardingStatusKey;
    private onboardingStatus!: OnboardingStatus;

    get canShow(): boolean {
        return this.authService.getAccountId() === AccountTypeId.ICGroup;
    }

    get isComplete(): boolean {
        return this.onboardingStatus[this.key] as boolean;
    }

    constructor(
        private store: Store,
        private authService: AuthService,
        private accountService: AccountService
    ) {}

    ngOnInit(): void {
        this.onboardingStatus =
            this.accountType === 'client'
                ? this.store.selectSnapshot(state => state.clientState.onboardingStatus)
                : this.store.selectSnapshot(state => state.accountState.onboardingStatus);
    }

    toggleComplete(): void {
        this.accountService.updateStatus(this.accountId, this.key).subscribe((onboardingStatus: OnboardingStatus) => {
            this.onboardingStatus = onboardingStatus;
            this.store.dispatch(
                this.accountType === 'client'
                    ? new UpdateClientOnboardingStatusState(onboardingStatus)
                    : new UpdateOnboardingStatusState(onboardingStatus)
            );
        });
    }
}
