import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { SubscriptionService } from './subscription.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, map, switchMap } from 'rxjs/operators';
import { of } from 'rxjs';
import { SubscriptionModel } from '../models/subscription.model';
import { SchoolService } from '../shared/services/school.service';

interface SubscriptionViewVm {
    subscription: SubscriptionModel | null;
    remainingSchools: number;
    balance: number;
}

@Component({
    templateUrl: './subscription-view.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionViewComponent {
    private readonly route = inject(ActivatedRoute);
    private readonly service = inject(SubscriptionService);
    private readonly schoolService = inject(SchoolService);

    private readonly subscriptionId = this.resolveSubscriptionId();

    private readonly emptyVm: SubscriptionViewVm = {
        subscription: null,
        remainingSchools: 0,
        balance: 0,
    };

    private readonly vmState = signal<SubscriptionViewVm>(this.emptyVm);

    readonly vm = computed(() => this.vmState());
    readonly subscription = computed(() => this.vm().subscription);
    readonly remainingSchools = computed(() => this.vm().remainingSchools);
    readonly balance = computed(() => this.vm().balance);
    readonly isBalanceNegative = computed(() => this.balance() < 0);
    readonly paymentMethodName = computed(() => this.subscription()?.paymentMethod?.name || 'N/A');
    readonly balanceText = computed(() => {
        const balance = this.balance();
        const absBalance = Math.abs(balance);
        return `${balance} school${absBalance === 1 ? '' : 's'}`;
    });

    getStatusColor(status?: string): string {
        switch (status?.toLowerCase()) {
            case 'active':
                return 'green';
            case 'suspended':
                return 'orange';
            case 'cancelled':
                return 'red';
            case 'trial':
                return 'blue';
            default:
                return 'default';
        }
    }

    constructor() {
        this.service
            .getOne(this.subscriptionId)
            .pipe(
                switchMap(subscription => {
                    if (!subscription) {
                        return of(this.emptyVm);
                    }
                    const remaining$ = subscription.accountId
                        ? this.schoolService.getSchoolCount(subscription.accountId)
                        : of(0);
                    return remaining$.pipe(
                        map(remaining => ({
                            subscription,
                            remainingSchools: remaining ?? 0,
                            balance: (remaining ?? 0) - (subscription?.noOfSchool ?? 0),
                        }))
                    );
                }),
                catchError(() => of(this.emptyVm)),
                takeUntilDestroyed()
            )
            .subscribe(vm => this.vmState.set(vm));
    }

    private resolveSubscriptionId(): number {
        const parentParam =
            this.route.parent?.snapshot.paramMap.get('subscriptionId') ??
            this.route.parent?.snapshot.paramMap.get('id');
        const selfParam =
            this.route.snapshot.paramMap.get('subscriptionId') ??
            this.route.snapshot.paramMap.get('id');
        return Number(parentParam ?? selfParam ?? 0) || 0;
    }
}
