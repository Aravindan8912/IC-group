import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SubscriptionRoutingModule } from './subscription-routing.module';
// FormsModule and ReactiveFormsModule already imported below; RouterModule imported below
import { SubscriptionComponent } from './subscription.component';
import { SubscriptionListComponent } from './subscription-list.component';
import { SubscriptionAddComponent } from './subscription-add.component';
import { SubscriptionEditComponent } from './subscription-edit.component';
import { SubscriptionViewComponent } from './subscription-view.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzMessageModule } from 'ng-zorro-antd/message';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { InvoiceModule } from '../invoice/invoice.module';
import { PaymentModule } from '../payment/payment.module';
import { ComponentsModule } from '../shared/components/components.module';
import { PipesModule } from '../shared/pipes/pipes.module';
import { DirectiveModule } from '../shared/directives/directive.module';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        SubscriptionRoutingModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzButtonModule,
        NzEmptyModule,
        NzTabsModule,
        NzTableModule,
        NzTagModule,
        NzIconModule,
        NzToolTipModule,
        NzGridModule,
        NzDatePickerModule,
        NzCardModule,
        NzDividerModule,
        NzPaginationModule,
        NzMessageModule,
        NzNotificationModule,
        NzRadioModule,
        NzSpinModule,
        ComponentsModule,
        PipesModule,
        DirectiveModule,
        InvoiceModule,
        PaymentModule,
        RouterModule,
    ],
    declarations: [
        SubscriptionComponent,
        SubscriptionListComponent,
        SubscriptionAddComponent,
        SubscriptionEditComponent,
        SubscriptionViewComponent,
    ],
})
export class SubscriptionModule {}
