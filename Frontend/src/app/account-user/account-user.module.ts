import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { AccountUserComponent } from './account-user.component';
import { UserService } from './user.service';
import { NzFormModule } from 'ng-zorro-antd/form';
import { ComponentsModule } from '../shared/components/components.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AccountUserViewComponent } from './account-user-view.component';
import { PipesModule } from '../shared/pipes/pipes.module';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzModalModule } from 'ng-zorro-antd/modal';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        NzInputModule,
        NzSelectModule,
        NzIconModule,
        NzFormModule,
        NzDatePickerModule,
        NzModalModule,
        PipesModule,
        ComponentsModule,
    ],
    declarations: [AccountUserComponent, AccountUserViewComponent],
    providers: [UserService],
    exports: [AccountUserComponent, AccountUserViewComponent],
})
export class AccountUserModule {}
