import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { PaymentRoutingModule } from './payment-routing.module';
import { PaymentComponent } from './payment.component';
import { PaymentListComponent } from './payment-list.component';
import { PaymentCreateComponent } from './payment-create.component';
import { PaymentViewComponent } from './payment-view.component';
import { PaymentStatusComponent } from './payment-status.component';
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
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzDescriptionsModule } from 'ng-zorro-antd/descriptions';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { ComponentsModule } from '../shared/components/components.module';
import { PipesModule } from '../shared/pipes/pipes.module';
import { DirectiveModule } from '../shared/directives/directive.module';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        RouterModule,
        PaymentRoutingModule,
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
        NzSpinModule,
        NzBadgeModule,
        NzDescriptionsModule,
        NzAlertModule,
        NzEmptyModule,
        ComponentsModule,
        PipesModule,
        DirectiveModule
    ],
    declarations: [
        PaymentComponent,
        PaymentListComponent,
        PaymentCreateComponent,
        PaymentViewComponent,
        PaymentStatusComponent
    ],
    exports: [
        PaymentListComponent,
        PaymentViewComponent
    ],
})
export class PaymentModule {}

