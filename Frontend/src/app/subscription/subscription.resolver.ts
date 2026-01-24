import { ActivatedRouteSnapshot, ResolveFn, RouterStateSnapshot } from "@angular/router";
import { SubscriptionService } from "./subscription.service";
import { inject } from "@angular/core";
import { catchError, EMPTY, map, Observable, of } from "rxjs";
import { NumberHelper } from "../utilities/number.helper";
import { SubscriptionModel } from "../models/subscription.model";   
import { Router } from "@angular/router";

export const SubscriptionResolver: ResolveFn<SubscriptionModel> = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
    subscriptionService: SubscriptionService = inject(SubscriptionService),
    router: Router = inject(Router)
): Observable<SubscriptionModel> =>
    subscriptionService.get(NumberHelper.toNumber(route.paramMap.get('subscriptionId'))).pipe(
        catchError(() => {
            router.navigate(['/ic-group/subscriptions/list']);
            return EMPTY;
        })  
    );

export const SubscriptionBreadCrumbResolver: ResolveFn<string> = (
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot,
    subscriptionService: SubscriptionService = inject(SubscriptionService)
): Observable<string> =>
    subscriptionService.get(NumberHelper.toNumber(route.paramMap.get('subscriptionId'))).pipe(
        map((subscription: SubscriptionModel) => subscription.account?.name ?? 'Subscription'),
        catchError(() => of('Subscription'))
    );