import { ChangeDetectionStrategy, Component } from "@angular/core";

@Component({
    templateUrl: './payment.component.html',
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class PaymentComponent {}