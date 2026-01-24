import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SubscriptionComponent } from './subscription.component';
import { SubscriptionListComponent } from './subscription-list.component';
import { SubscriptionAddComponent } from './subscription-add.component';
import { SubscriptionEditComponent } from './subscription-edit.component';
import { SubscriptionViewComponent } from './subscription-view.component';

const routes: Routes = [
    {
        path: '',
        component: SubscriptionComponent,
        data: { breadcrumb: 'Subscriptions' },
        children: [
            { path: '', redirectTo: 'subscription', pathMatch: 'full' },
            {
                path: 'subscription',
                component: SubscriptionComponent,
                data: { breadcrumb: 'Subscription' },
                children: [
                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                    { path: 'list', component: SubscriptionListComponent, data: { breadcrumb: 'All Subscriptions' } },
                    { path: 'add', component: SubscriptionAddComponent, data: { breadcrumb: 'Add Subscription' } },
                    { path: 'edit/:id', component: SubscriptionEditComponent, data: { breadcrumb: 'Edit Subscription' } },
                    { path: 'view/:id', component: SubscriptionViewComponent, data: { breadcrumb: 'View Subscription' } },
                ],
            },
            {
                path: 'invoice',
                loadChildren: () => import('../invoice/invoice-routing.module').then(m => m.InvoiceRoutingModule),
                data: { breadcrumb: 'Invoices' }
            },
            {
                path: 'payment',
                loadChildren: () => import('../payment/payment-routing.module').then(m => m.PaymentRoutingModule),
                data: { breadcrumb: 'Payments' }
            },
        ],
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class SubscriptionRoutingModule {}
