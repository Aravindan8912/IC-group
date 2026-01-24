import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { InvoiceRoutingModule } from './invoice-routing.module';
import { InvoiceComponent } from './invoice.component';
import { InvoiceListComponent } from './invoice-list.component';
import { InvoiceAddComponent } from './invoice-add.component';
import { InvoiceEditComponent } from './invoice-edit.component';
import { InvoiceViewComponent } from './invoice-view.component';
import { ComponentsModule } from '../shared/components/components.module';
import { PipesModule } from '../shared/pipes/pipes.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzMessageModule } from 'ng-zorro-antd/message';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { PaymentModule } from '../payment/payment.module';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        RouterModule,
        InvoiceRoutingModule,
        NzTableModule,
        NzButtonModule,
        NzTagModule,
        NzIconModule,
        NzToolTipModule,
        NzInputModule,
        NzSelectModule,
        NzDatePickerModule,
        NzMessageModule,
        NzNotificationModule,
        NzCardModule,
        NzFormModule,
        NzGridModule,
        NzDividerModule,
        NzSpinModule,
        NzAlertModule,
        ComponentsModule,
        PipesModule,
        DirectiveModule,
        PaymentModule
    ],
    declarations: [
        InvoiceComponent,
        InvoiceListComponent,
        InvoiceAddComponent,
        InvoiceEditComponent,
        InvoiceViewComponent
    ],
    exports: [
        InvoiceListComponent,
        InvoiceViewComponent
    ]
})
export class InvoiceModule {}
