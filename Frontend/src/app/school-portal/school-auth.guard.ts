import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { getAccountTypeIdByRole } from '../models/helpers/role.helper';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Injectable({
    providedIn: 'root',
})
export class SchoolAuthGuard implements CanActivate {
    constructor(
        private authService: AuthService,
        private router: Router
    ) {}

    canActivate(): boolean {
        const roleId = this.authService.getRoleId();
        const accountTypeId = getAccountTypeIdByRole(roleId);

        if (
            accountTypeId === AccountTypeId.ICGroup ||
            accountTypeId === AccountTypeId.Client ||
            accountTypeId === AccountTypeId.District ||
            accountTypeId === AccountTypeId.School
        ) {
            return true;
        }

        this.authService.navigateToOtherRoutes('noAccess');
        return false;
    }
}
