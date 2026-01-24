import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NgxsModule } from '@ngxs/store';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { AccountUserModule } from '../account-user/account-user.module';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { ComponentsModule } from '../shared/components/components.module';
import { SafetyStarComponent } from './safety-star.component';
import { SafetyStarService } from './safety-star.service';
import { SafetyStarFormComponent } from './safety-star-form.component';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { SafetyStarListComponent } from './safety-star-list.component';
import { SafetyStarAwardsComponent } from './safety-star-awards.component';
import { NzSpinModule } from 'ng-zorro-antd/spin';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        RouterModule,
        NzTableModule,
        NzModalModule,
        NzButtonModule,
        NzDatePickerModule,
        NzTagModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        NzPaginationModule,
        NzSpinModule,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        NgxsModule.forFeature([SearchesState]),
        AccountUserModule,
    ],
    exports: [SafetyStarAwardsComponent],
    declarations: [SafetyStarComponent, SafetyStarFormComponent, SafetyStarListComponent, SafetyStarAwardsComponent],
    providers: [SafetyStarService],
})
export class SafetyStarModule {}
