import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { map, tap } from 'rxjs/operators';
import { plainToClass } from 'class-transformer';
import * as urls from '../utilities/urls';
import { AuthUser, ChangePassword, ForgotPasswordDto, LoginDto, ResetPasswordDto } from '../models/auth-user';
import { AuthRoutes, ClientRoutes, ICGroupRoutes, SchoolRoutes } from '../utilities/routes';
import { AccountUser } from '../models/account-user';
import { UpdateDisplayName, UpdateLoggedInState } from './auth.state';
import { Store as NxStore } from '@ngxs/store';
import { Account } from '../models/account';
import { TreeNode, findNodeById } from '../models/types/tree.type';
import { getAccountTree } from '../account/account.helper';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { Assert } from '../utilities/assert';
import { getAccountTypeIdByRole } from '../models/helpers/role.helper';
import { ClearSearchState } from '../shared/states/search.state';

@Injectable({
    providedIn: 'root',
})
export class AuthService {
    constructor(
        private httpClient: HttpClient,
        private router: Router,
        private store: NxStore
    ) {}

    private static AUTH_USER = 'AUTH_USER';
    private static AUTH_USER_NAME = 'AUTH_USER_NAME';
    private static AUTH_USER_ID = 'AUTH_USER_ID';
    private static AUTH_IMPERSONATOR_USER_ID = 'AUTH_IMPERSONATOR_USER_ID';
    private static AUTH_IMPERSONATOR_ROLE_ID = 'AUTH_IMPERSONATOR_ROLE_ID';
    private static AUTH_ACCOUNT_ID = 'AUTH_ACCOUNT_ID';
    private static AUTH_PARENT_ACCOUNT_ID = 'AUTH_PARENT_ACCOUNT_ID';
    private static AUTH_ROLE_ID = 'AUTH_ROLE_ID';
    private static AUTH_ACCOUNT_TYPE_ID = 'AUTH_ACCOUNT_TYPE_ID';
    private static AUTH_USER_DISPLAY_NAME = 'AUTH_USER_DISPLAY_NAME';
    private static AUTH_TOKEN = 'AUTH_TOKEN';
    private static REFRESH_TOKEN = 'REFRESH_TOKEN';

    accountTree: TreeNode<Account>[] = [];
    accountTreeInitialized = false;

    init(): void {
        this.store.dispatch(new UpdateLoggedInState(this.isLoggedIn()));
        this.store.dispatch(new UpdateDisplayName(this.getDisplayName() || ''));
    }

    login(value: LoginDto): Observable<AuthUser> {
        return this.httpClient.post<AuthUser>(urls.AuthUrls.login, value).pipe(tap((authUser: AuthUser) => this.setAuthUser(authUser)));
    }

    refreshTokens(): Observable<AuthUser> {
        return this.httpClient
            .post<AuthUser>(urls.AuthUrls.refreshTokens, {
                refreshToken: this.getRefreshToken(),
            })
            .pipe(
                tap(authUser => {
                    this.setAuthUser(authUser);
                })
            );
    }

    listAccounts(): Observable<AccountUser[]> {
        return this.httpClient.get<AccountUser[]>(urls.AuthUrls.listAccounts).pipe(
            map((accountUsers: AccountUser[]) => {
                const accountUsersTyped = accountUsers.map((au: AccountUser) => plainToClass(AccountUser, au));
                this.accountTree = getAccountTree(accountUsersTyped);
                this.accountTreeInitialized = true;
                return accountUsersTyped;
            })
        );
    }

    switchAccountById(accountId: number) {
        const au = new AccountUser();
        au.accountId = accountId;
        au.userId = this.getUserId();
        return this.switchAccount(au);
    }

    switchAccount(accountUser: AccountUser) {
        return this.httpClient
            .post<AuthUser>(urls.AuthUrls.switchAccount, accountUser)
            .pipe(tap((authUser: AuthUser) => this.setAuthUser(authUser)));
    }

    impersonateAccount(accountId: number, userId: number | null = null): Observable<AuthUser> {
        return this.httpClient
            .post<AuthUser>(urls.AuthUrls.impersonateUser, { userId: userId || this.getUserId(), accountId })
            .pipe(tap((authUser: AuthUser) => this.setAuthUser(authUser, ['SchoolsList'])));
    }

    logoutImpersonate(): Observable<AuthUser> {
        return this.httpClient
            .post<AuthUser>(urls.AuthUrls.logoutImpersonate, {})
            .pipe(tap((authUser: AuthUser) => this.setAuthUser(authUser, ['SchoolsList'])));
    }

    forgotPassword(value: ForgotPasswordDto): Observable<boolean> {
        return this.httpClient.post<boolean>(urls.AuthUrls.forgotPassword, value);
    }

    resetPassword(value: ResetPasswordDto): Observable<boolean> {
        return this.httpClient.post<boolean>(urls.AuthUrls.resetPassword, value);
    }

    changePassword(changePassword: ChangePassword): Observable<boolean> {
        return this.httpClient.put<boolean>(`${urls.AuthUrls.changePassword}`, changePassword);
    }

    loginToOpenEdX(returnUrl?: string): Observable<any> {
        return this.httpClient.post(`${urls.AuthUrls.openedxLogin}`, { returnUrl: returnUrl });
    }

    redirectToOpenEdX(returnUrl?: string): void {
        this.loginToOpenEdX(returnUrl).subscribe({
            next: response => {
                window.location.href = response.ssoUrl;
            },
            error: error => {
                console.error('SSO login failed:', error);
            },
        });
    }

    navigateBasedOnAccountTypeId(authUser: AuthUser): Promise<boolean> {
        if (!authUser?.accountUser) {
            this.router.navigate([AuthRoutes['login']]);
            return Promise.resolve(false);
        }

        let routes = [];
        const accountTypeId = authUser.accountUser.accountTypeId;
        switch (accountTypeId) {
            case AccountTypeId.ICGroup:
                routes.push(ICGroupRoutes['default']);
                break;
            case AccountTypeId.Client:
                routes.push(...[ClientRoutes['default'], this.getAccountId()]);
                break;
            case AccountTypeId.District:
            case AccountTypeId.School:
                routes.push(...[SchoolRoutes['default'], this.getParentAccountId(), 'schools', this.getAccountId()]);
                break;
        }
        if (authUser.changePassword) {
            routes =
                accountTypeId === AccountTypeId.ICGroup
                    ? [routes[0], 'change-password']
                    : accountTypeId === AccountTypeId.Client
                    ? [routes[0], 'change-password']
                    : [routes[0], routes[1], 'change-password'];
        }
        return this.router.navigate(routes);
    }

    navigateToRedirectUrl(redirectUrl: string): void {
        let route = '';
        if (redirectUrl.startsWith('profile')) {
            switch (this.getAccountTypeId()) {
                case AccountTypeId.ICGroup:
                    route = ICGroupRoutes['profile'];
                    break;
                case AccountTypeId.Client:
                    const clientId = this.getAccountId();
                    route = ClientRoutes['profile'].replace(':clientId', clientId ? clientId.toString() : '0');
                    break;
                case AccountTypeId.District:
                case AccountTypeId.School:
                    const parentAccountId = this.getParentAccountId();
                    route = SchoolRoutes['profile'].replace(':clientId', parentAccountId ? parentAccountId.toString() : '0');
                    break;
            }
            this.router.navigate([route]);
        } else if (redirectUrl.startsWith('/join-event')) {
            this.joinEvent(redirectUrl.replace('/join-event/', ''));
        } else {
            this.navigateToOtherRoutes('noAccess');
        }
    }

    joinEvent(eventId: string): void {
        window.location.href = `#/school-portal/${this.getParentAccountId()}/schools/${this.getAccountId()}/events/list?openEvent=${eventId}`;
        window.location.reload();
    }

    navigateToOtherRoutes(routeName: 'noAccess' | 'noSchoolSelected' | 'subscriptionExpired' = 'noAccess') {
        this.router.navigate([AuthRoutes[routeName]]);
    }

    navigateToSchoolsList(parentAccountId: number, roleId: number): Promise<boolean> {
        switch (getAccountTypeIdByRole(roleId)) {
            case AccountTypeId.ICGroup:
                return this.router.navigate(['/ic-group/clients', parentAccountId, 'schools', 'list']);
            case AccountTypeId.Client:
                return this.router.navigate(['/client-portal', parentAccountId, 'schools', 'list']);
        }
        return this.router.navigate([AuthRoutes['login']]);
    }

    getCurrentAccountFromTree(): Account | null {
        if (Assert.isEmptyArray(this.accountTree)) {
            return null;
        }
        // loop through accountTree to find the current account
        for (const at of this.accountTree) {
            const account = findNodeById(at, this.getAccountId());
            if (account) {
                return account;
            }
        }
        return null;
    }

    private setAuthUser(authUser: AuthUser, exceptSearchNames: string[] | undefined = undefined): void {
        if (!authUser) {
            console.error('setAuthUser called with null/undefined authUser');
            return;
        }

        sessionStorage.clear();
        sessionStorage.setItem(AuthService.AUTH_USER, JSON.stringify(authUser));
        sessionStorage.setItem(AuthService.AUTH_USER_ID, (authUser.userId ?? 0).toString());
        sessionStorage.setItem(AuthService.AUTH_IMPERSONATOR_USER_ID, (authUser.impersonaterUserId ?? 0).toString());
        sessionStorage.setItem(AuthService.AUTH_IMPERSONATOR_ROLE_ID, (authUser.impersonaterRoleId ?? 0).toString());
        sessionStorage.setItem(AuthService.AUTH_USER_NAME, authUser.userName || '');
        sessionStorage.setItem(AuthService.AUTH_USER_DISPLAY_NAME, authUser.name || '');

        // Safely handle accountUser which might be null/undefined
        const accountUser = authUser.accountUser;
        if (accountUser) {
            sessionStorage.setItem(AuthService.AUTH_ACCOUNT_ID, (accountUser.accountId ?? 0).toString());
            sessionStorage.setItem(AuthService.AUTH_PARENT_ACCOUNT_ID, (accountUser.parentAccountId ?? 0).toString());
            sessionStorage.setItem(AuthService.AUTH_ROLE_ID, (accountUser.roleId ?? 0).toString());
            sessionStorage.setItem(AuthService.AUTH_ACCOUNT_TYPE_ID, (accountUser.accountTypeId ?? 0).toString());
        } else {
            // Set defaults if accountUser is missing
            sessionStorage.setItem(AuthService.AUTH_ACCOUNT_ID, '0');
            sessionStorage.setItem(AuthService.AUTH_PARENT_ACCOUNT_ID, '0');
            sessionStorage.setItem(AuthService.AUTH_ROLE_ID, '0');
            sessionStorage.setItem(AuthService.AUTH_ACCOUNT_TYPE_ID, '0');
        }

        this.setAuthToken(authUser.authToken || '');
        this.setRefreshToken(authUser.refreshToken || '');
        this.store.dispatch(new UpdateLoggedInState(this.isLoggedIn()));
        this.store.dispatch(new UpdateDisplayName(authUser.name || ''));
        this.store.dispatch(new ClearSearchState(exceptSearchNames));
    }

    getUserId(): number {
        return Number(sessionStorage.getItem(AuthService.AUTH_USER_ID)) || 0;
    }

    getImpersonatorUserId(): number {
        return Number(sessionStorage.getItem(AuthService.AUTH_IMPERSONATOR_USER_ID)) || 0;
    }

    getImpersonaterRoleId(): number {
        return Number(sessionStorage.getItem(AuthService.AUTH_IMPERSONATOR_ROLE_ID)) || 0;
    }

    getUserName(): string {
        return sessionStorage.getItem(AuthService.AUTH_USER_NAME) || '';
    }

    isLoggedIn(): boolean {
        return this.getUserId() > 0;
    }

    isImpersonating(): boolean {
        return Assert.isPositiveNumber(Number(sessionStorage.getItem(AuthService.AUTH_IMPERSONATOR_USER_ID)));
    }

    isGuestUser(): boolean {
        return !this.isLoggedIn();
    }

    getAccountId(): number {
        return Number(sessionStorage.getItem(AuthService.AUTH_ACCOUNT_ID)) || 0;
    }

    getParentAccountId(): number {
        return Number(sessionStorage.getItem(AuthService.AUTH_PARENT_ACCOUNT_ID)) || 0;
    }

    getRoleId(): number {
        return Number(sessionStorage.getItem(AuthService.AUTH_ROLE_ID)) || 0;
    }

    getAccountTypeId(): number {
        return Number(sessionStorage.getItem(AuthService.AUTH_ACCOUNT_TYPE_ID)) || 0;
    }

    getDisplayName(): string | null {
        return sessionStorage.getItem(AuthService.AUTH_USER_DISPLAY_NAME);
    }

    setDisplayName(displayName: string): void {
        sessionStorage.setItem(AuthService.AUTH_USER_DISPLAY_NAME, displayName);
        this.store.dispatch(new UpdateDisplayName(displayName));
    }

    private setAuthToken(token: string): void {
        sessionStorage.setItem(AuthService.AUTH_TOKEN, token);
    }

    getAuthToken(): string | null {
        return sessionStorage.getItem(AuthService.AUTH_TOKEN);
    }

    private setRefreshToken(token: string): void {
        sessionStorage.setItem(AuthService.REFRESH_TOKEN, token);
    }

    getRefreshToken(): string | null {
        return sessionStorage.getItem(AuthService.REFRESH_TOKEN);
    }

    setGuestAuthToken(guestToken: string): void {
        sessionStorage.setItem(AuthService.AUTH_TOKEN, guestToken);
        this.store.dispatch(new UpdateLoggedInState(true));
    }

    logout(): void {
        sessionStorage.clear();
        this.store.dispatch(new UpdateLoggedInState());
        this.store.dispatch(new UpdateDisplayName(''));
        this.router.navigate([AuthRoutes['login']]);
    }
}
