// ClientListResolver
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn, Router, RouterStateSnapshot } from '@angular/router';
import { EMPTY, Observable, catchError, of, tap } from 'rxjs';
import { Account } from '../models/account';
import { AccountService } from '../account/account.service';
import { NumberHelper } from '../utilities/number.helper';
import { Store } from '@ngxs/store';
import { UpdateClientOnboardingStatusState } from '../account/account.state';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

export const ClientResolver: ResolveFn<Account> = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
    ngxsStore: Store = inject(Store),
    router: Router = inject(Router),
    accountService: AccountService = inject(AccountService),
    authService: AuthService = inject(AuthService)
): Observable<Account> => {
    const clientId =
        authService.getAccountTypeId() === AccountTypeId.Client
            ? authService.getAccountId()
            : NumberHelper.toNumber(route.paramMap.get('clientId'));
    return accountService.get(clientId).pipe(
        tap((account: Account) => {
            ngxsStore.dispatch(new UpdateClientOnboardingStatusState(account.onboardingStatus));
        }),
        catchError(() => {
            router.navigate(['../list']);
            return EMPTY;
        })
    );
};

export const ClientBreadCrumbResolver: ResolveFn<string> = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
    accountService: AccountService = inject(AccountService),
    authService: AuthService = inject(AuthService)
): Observable<string> => {
    const clientId =
        authService.getAccountTypeId() === AccountTypeId.Client
            ? authService.getAccountId()
            : NumberHelper.toNumber(route.paramMap.get('clientId'));
    return accountService.getAccountName(clientId).pipe(
        catchError(() => {
            return 'Client';
        })
    );
};

export const ClientAccountIdResolver: ResolveFn<number> = (route: ActivatedRouteSnapshot): Observable<number> => {
    const authService: AuthService = inject(AuthService);
    if (authService.getAccountTypeId() === AccountTypeId.Client) {
        return of(authService.getAccountId());
    }
    return of(NumberHelper.toNumber(route.parent?.parent?.params['clientId']) || 0);
};
