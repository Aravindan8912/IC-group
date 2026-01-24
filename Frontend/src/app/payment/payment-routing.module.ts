import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PaymentComponent } from './payment.component';
import { PaymentListComponent } from './payment-list.component';
import { PaymentCreateComponent } from './payment-create.component';
import { PaymentViewComponent } from './payment-view.component';
import { PaymentStatusComponent } from './payment-status.component';

const routes: Routes = [
    {
        path: '',
        component: PaymentComponent,
        data: { breadcrumb: 'Payments' },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: PaymentListComponent, data: { breadcrumb: 'All Payments' } },
            { path: 'add', component: PaymentCreateComponent, data: { breadcrumb: 'Add Payment' } },
            { path: 'view/:paymentId', component: PaymentViewComponent, data: { breadcrumb: 'View Payment' } },
            { path: 'status', component: PaymentStatusComponent, data: { breadcrumb: 'Payment Status' } }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class PaymentRoutingModule {}