// ClientListResolver
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn, Router, RouterStateSnapshot } from '@angular/router';
import { EMPTY, Observable, catchError, of, tap } from 'rxjs';
import { Account } from '../models/account';
import { AccountService } from '../account/account.service';
import { NumberHelper } from '../utilities/number.helper';
import { Store } from '@ngxs/store';
import { UpdateDisplayTermsState, UpdateOnboardingStatusState } from './account.state';

export const SchoolResolver: ResolveFn<Account> = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
    ngxsStore: Store = inject(Store),
    router: Router = inject(Router),
    accountService: AccountService = inject(AccountService)
): Observable<Account> =>
    accountService.get(NumberHelper.toNumber(route.paramMap.get('schoolId'))).pipe(
        tap((account: Account) => {
            ngxsStore.dispatch(new UpdateOnboardingStatusState(account.onboardingStatus));
            ngxsStore.dispatch(new UpdateDisplayTermsState(account.displayTerms));
        }),
        catchError(() => {
            router.navigate(['../list']);
            return EMPTY;
        })
    );

export const SchoolAccountIdResolver: ResolveFn<number> = (route: ActivatedRouteSnapshot): Observable<number> =>
    of(NumberHelper.toNumber(route.parent?.params['schoolId']) || 0);
