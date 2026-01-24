import { ActivatedRouteSnapshot, ResolveFn, RouterStateSnapshot } from '@angular/router';
import { TreeNode } from '../models/types/tree.type';
import { Account } from '../models/account';
import { inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { Assert } from '../utilities/assert';
import { Observable, catchError, mergeMap, of } from 'rxjs';
import { AccountService } from '../account/account.service';
import { NumberHelper } from '../utilities/number.helper';

export const schoolPortalInitAccountTree: ResolveFn<TreeNode<Account>[]> = () => {
    const authService = inject(AuthService);

    if (Assert.isNotEmptyArray(authService.accountTree)) {
        return authService.accountTree;
    }

    return authService.listAccounts().pipe(
        mergeMap(() => {
            return of(authService.accountTree);
        })
    );
};

export const SchoolBreadCrumbResolver: ResolveFn<string> = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
    accountService: AccountService = inject(AccountService)
): Observable<string> =>
    accountService.getAccountName(NumberHelper.toNumber(route.paramMap.get('schoolId'))).pipe(
        catchError(() => {
            return 'School';
        })
    );
