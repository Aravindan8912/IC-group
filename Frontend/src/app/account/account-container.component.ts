import { Component } from '@angular/core';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { AuthService } from '../auth/auth.service';

@Component({
    templateUrl: './account-container.component.html',
})
export class AccountContainerComponent {
    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    constructor(private authService: AuthService) {}
}
