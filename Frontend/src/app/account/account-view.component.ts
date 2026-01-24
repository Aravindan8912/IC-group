import { Component } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { AuthService } from '../auth/auth.service';

@Component({
    templateUrl: './account-view.component.html',
})
export class AccountViewComponent {
    accountId: number;

    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private authService: AuthService
    ) {
        const accountTypeId = this.authService.getAccountTypeId();
        if (accountTypeId === AccountTypeId.Client) {
            const clientAccountId = this.authService.getAccountId();
            // Only use authService accountId if it's valid (not 0)
            if (clientAccountId > 0) {
                this.accountId = clientAccountId;
            } else {
                // Fallback to route param if authService returns 0
                this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.params['clientId']) || 0;
            }
        } else {
            this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.params['schoolId']) || 0;
        }
    }
}