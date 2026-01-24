import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-subscription',
    template: `<router-outlet></router-outlet>`,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SubscriptionComponent {}


