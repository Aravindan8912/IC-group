import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { AuthRoutingModule } from './auth-routing.module';
import { AuthComponent } from './auth.component';
import { LoginComponent } from './login/login.component';
import { ForgotPaswordComponent } from './forgot-password/forgot-password.component';
import { ResetPaswordComponent } from './reset-password/reset-password.component';
import { NgxsModule } from '@ngxs/store';
import { AuthState } from './auth.state';
import { ComponentsModule } from '../shared/components/components.module';
import { NoAccessComponent } from './others/no-access.component';
import { NoSchoolComponent } from './others/no-school-selected.component';
import { SubscriptionExpiredComponent } from './others/subscription-expired.component';
import { NzEmptyModule } from 'ng-zorro-antd/empty';

@NgModule({
    declarations: [AuthComponent, LoginComponent, ForgotPaswordComponent, ResetPaswordComponent, NoAccessComponent, NoSchoolComponent, SubscriptionExpiredComponent],
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        AuthRoutingModule,
        NzButtonModule,
        NzFormModule,
        NzInputModule,
        NzDatePickerModule,
        NzSelectModule,
        NzIconModule,
        NzCheckboxModule,
        NzNotificationModule,
        NzToolTipModule,
        NzAlertModule,
        NzEmptyModule,
        ComponentsModule,
        NgxsModule.forFeature([AuthState]),
    ],
    providers: [],
})
export class AuthModule {}
