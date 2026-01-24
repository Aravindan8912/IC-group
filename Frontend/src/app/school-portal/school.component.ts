import { Component, OnDestroy } from '@angular/core';
import { Store } from '@ngxs/store';
import { Observable, Subscription } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { WindowStateModel } from '../window.state';
import { AuthUser } from '../models/auth-user';
import { Account } from '../models/account';
import { getAccountTypeIdByRole } from '../models/helpers/role.helper';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    templateUrl: './school.component.html',
})
export class SchoolComponent implements OnDestroy {
    currentAccountId = this.authService.getAccountId();
    currentAccount: Account | null = null;
    displayName = this.authService.getDisplayName();
    windowState$!: Observable<WindowStateModel>;
    showMenu = false;
    private subscriptions: Subscription[] = [];

    get currentYear(): string {
        return DateTimeHelper.getYear();
    }

    get accountId(): number {
        return this.authService.getAccountId();
    }

    get isImpersonating(): boolean {
        return this.authService.isImpersonating();
    }

    get consoleName(): string {
        return getAccountTypeIdByRole(this.authService.getImpersonaterRoleId()) === AccountTypeId.ICGroup
            ? 'Admin Console'
            : 'Client Console';
    }

    constructor(
        public authService: AuthService,
        private store: Store
    ) {
        this.windowState$ = this.store.select(state => state.windowState);
        this.subscriptions.push(
            this.store
                .select(state => state.authState)
                .subscribe(authState => {
                    this.displayName = authState.displayName;
                })
        );
        this.currentAccount = this.authService.getCurrentAccountFromTree();
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    toggleMenu() {
        this.showMenu = !this.showMenu;
    }

    changeSchool() {
        this.authService.switchAccountById(this.currentAccountId).subscribe((authUser: AuthUser) => {
            this.authService.navigateBasedOnAccountTypeId(authUser).then(() => {
                window.location.reload();
            });
        });
    }

    getHomePath(): any[] {
        return ['/school-portal', this.currentAccount?.parentAccountId || 0, 'schools', this.currentAccountId];
    }

    logoutImpersonate() {
        const parentAccountId = this.currentAccount?.parentAccountId;
        this.authService.logoutImpersonate().subscribe((authUser: AuthUser) => {
            if (parentAccountId) {
                this.authService.navigateToSchoolsList(parentAccountId, authUser.accountUser.roleId).then(() => {
                    window.location.reload();
                });
            } else {
                this.authService.navigateBasedOnAccountTypeId(authUser).then(() => {
                    window.location.reload();
                });
            }
        });
    }

    goToEdx(): void {
        this.authService.redirectToOpenEdX();
    }

    signOut(): void {
        this.authService.logout();
    }
}
