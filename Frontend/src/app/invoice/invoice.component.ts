import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
    selector: 'app-invoice',
    template: `<router-outlet></router-outlet>`,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InvoiceComponent {}
