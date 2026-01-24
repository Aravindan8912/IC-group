import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { InvoiceComponent } from './invoice.component';
import { InvoiceListComponent } from './invoice-list.component';
import { InvoiceAddComponent } from './invoice-add.component';
import { InvoiceEditComponent } from './invoice-edit.component';
import { InvoiceViewComponent } from './invoice-view.component';

const routes: Routes = [
    {
        path: '',
        component: InvoiceComponent,
        children: [
            
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: InvoiceListComponent, data: { breadcrumb: 'All Invoices' } },
            { path: 'add', component: InvoiceAddComponent, data: { breadcrumb: 'Add Invoice' } },
            { path: 'edit/:invoiceId', component: InvoiceEditComponent, data: { breadcrumb: 'Edit Invoice' } },
            { path: 'view/:invoiceId', component: InvoiceViewComponent, data: { breadcrumb: 'View Invoice' } },
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class InvoiceRoutingModule {}
