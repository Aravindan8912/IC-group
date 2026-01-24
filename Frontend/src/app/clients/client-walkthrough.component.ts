import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { PathNode, RouteHelper } from '../utilities/route.helper';
import { Assert } from '../utilities/assert';
import { NumberHelper } from '../utilities/number.helper';
import { getClientWalkthroughPages } from './client.helper';

@Component({
    templateUrl: './client-walkthrough.component.html',
})
export class ClientWalkthroughComponent implements OnInit, OnDestroy {
    private accountId = 0;
    private subscriptions: Subscription[] = [];
    private schoolPaths = getClientWalkthroughPages();
    currentNode: PathNode | null = null;

    get hasPrev(): boolean {
        return this.schoolPaths && RouteHelper.hasPrevTopLevelPathNode(this.schoolPaths);
    }

    get hasNext(): boolean {
        return this.schoolPaths && RouteHelper.hasNextTopLevelPathNode(this.schoolPaths);
    }

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.parent?.snapshot.params['clientId']) || 0;
        const statusNode: PathNode = { id: '', path: 'status', label: 'Status', children: [], isCurrent: false };
        this.schoolPaths = RouteHelper.insertStatusRoute(this.schoolPaths, statusNode);
    }

    ngOnInit(): void {
        const routerS = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(data => {
            const ne = data as NavigationEnd;
            const currentUrl = RouteHelper.getUrlFromPath(this.router.parseUrl(ne.urlAfterRedirects));
            const path = currentUrl.substring(currentUrl.indexOf('walkthrough/')).replace('walkthrough/', '');
            if (path.startsWith('status') === false) {
                this.findCurrentNodeFromPath(path);
            }
        });
        this.subscriptions.push(routerS);
        if (Assert.isNotEmptyArray(this.schoolPaths)) {
            const currentUrl = this.router.url;
            const searchString = `${this.accountId}/walkthrough/`;
            const path = (currentUrl?.substring(currentUrl.indexOf(searchString)) || '').replace(searchString, '');
            this.findCurrentNodeFromPath(path);
        }
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    moveNext(): void {
        const nextPathNode = RouteHelper.getNextTopLevelPathNode(this.schoolPaths);
        this.router.navigate([nextPathNode?.path], { relativeTo: this.activatedRoute }).then(() => {
            if (nextPathNode) {
                RouteHelper.markTopLevelNodeAsCurrent(this.schoolPaths, nextPathNode);
                this.currentNode = nextPathNode;
            }
        });
    }

    movePrev(): void {
        const nextPathNode = RouteHelper.getPrevTopLevelPathNode(this.schoolPaths);
        this.router.navigate([nextPathNode?.path], { relativeTo: this.activatedRoute }).then(() => {
            if (nextPathNode) {
                RouteHelper.markTopLevelNodeAsCurrent(this.schoolPaths, nextPathNode);
                this.currentNode = nextPathNode;
            }
        });
    }

    private findCurrentNodeFromPath(path: string) {
        this.currentNode = RouteHelper.findCurrentPathNodeFromPath(this.schoolPaths, path);
    }
}
