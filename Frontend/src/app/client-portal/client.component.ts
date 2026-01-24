import { Component, OnDestroy } from '@angular/core';
import { Store } from '@ngxs/store';
import { Observable, Subscription } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { WindowStateModel } from '../window.state';

@Component({
    templateUrl: './client.component.html',
})
export class ClientComponent implements OnDestroy {
    displayName = this.authService.getDisplayName();
    windowState$!: Observable<WindowStateModel>;
    showMenu = false;
    private subscriptions: Subscription[] = [];

    get currentYear(): string {
        return DateTimeHelper.getYear();
    }

    constructor(
        private authService: AuthService,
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
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    toggleMenu() {
        this.showMenu = !this.showMenu;
    }

    getHomePath(): any[] {
        return ['/client-portal', this.authService.getAccountId()];
    }

    getProfilePath(): any[] {
        return ['/client-portal', this.authService.getAccountId(), 'profile'];
    }

    getChangePasswordPath(): any[] {
        return ['/client-portal', this.authService.getAccountId(), 'change-password', 'view'];
    }

    signOut(): void {
        this.authService.logout();
    }
}
