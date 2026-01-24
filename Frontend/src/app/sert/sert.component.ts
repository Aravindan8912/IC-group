import { Component } from '@angular/core';
import { Router, NavigationEnd, ActivatedRoute } from '@angular/router';
import { filter } from 'rxjs/operators';
import { NzTabChangeEvent } from 'ng-zorro-antd/tabs';

@Component({
    templateUrl: './sert.component.html',
})
export class SertComponent {
    activeTab = 'master-list';
    showTab = true;

    constructor(
        private router: Router,
        private route: ActivatedRoute
    ) {
        this.router.events.pipe(filter(event => event instanceof NavigationEnd)).subscribe(event => {
            const navEvent = event as NavigationEnd;
            if (navEvent.url.includes('master-list')) {
                this.activeTab = 'master-list';
            } else if (navEvent.url.includes('charts')) {
                this.activeTab = 'charts';
            }

            this.showTab = !navEvent.url.includes('ic-group'); // Hide tabs for 'ic-group' route
        });

        // Set initial active tab based on current route
        if (this.router.url.includes('charts')) {
            this.activeTab = 'charts';
        } else {
            this.activeTab = 'master-list';
        }

        this.showTab = !this.router.url.includes('ic-group'); // Initial check for 'ic-group' route
    }

    navigateToTab(event: NzTabChangeEvent) {
        const tab = event.index === 0 ? 'master-list' : 'charts';
        this.activeTab = tab;
        this.router.navigate([tab], { relativeTo: this.route });
    }
}
