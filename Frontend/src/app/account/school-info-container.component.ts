import { Component, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { Select } from '@ngxs/store';
import { Observable, Subscription, filter } from 'rxjs';
import { AccountState, AccountStateModel } from './account.state';
import { DisplayTerms, defaultDisplayTerms } from '../models/types/display-terms.type';
import { RouteHelper } from '../utilities/route.helper';

@Component({
    templateUrl: './school-info-container.component.html',
})
export class SchoolInfoContainerComponent implements OnInit, OnDestroy {
    @Select(AccountState) accountStateModel$!: Observable<AccountStateModel>;
    displayTerms: DisplayTerms = defaultDisplayTerms;
    showEditSchoolInfoButton = false;
    private routeS: Subscription;

    constructor(private router: Router) {
        // if route ends with events/list then hide edit school info button
        this.routeS = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(data => {
            const ne = data as NavigationEnd;
            const currentUrl = RouteHelper.getUrlFromPath(this.router.parseUrl(ne.urlAfterRedirects));
            this.showEditSchoolInfoButton = !currentUrl.endsWith('/events/list');
        });
    }

    ngOnInit() {
        this.accountStateModel$.subscribe((state: AccountStateModel) => {
            this.displayTerms = state.displayTerms;
        });

        // if route ends with events/list then hide edit school info button
        const currentUrl = RouteHelper.getUrlFromPath(this.router.parseUrl(this.router.url));
        this.showEditSchoolInfoButton = !currentUrl.endsWith('/events/list');
    }

    ngOnDestroy(): void {
        this.routeS.unsubscribe();
    }
}
