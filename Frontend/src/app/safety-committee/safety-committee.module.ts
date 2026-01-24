import { NgModule } from '@angular/core';

import { SafetyCommitteeComponent } from './safety-committee.component';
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
import { SafetyCommitteeMinutesListComponent } from './safety-committee-minutes-list.component';
import { AccountModule } from '../account/account.module';
import { AccountUserModule } from '../account-user/account-user.module';
import { SafetyCommitteeMinuteFormComponent } from './safety-committee-minute-form.component';
import { SafetyCommitteeMinuteViewComponent } from './safety-committee-minute-view.component';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { SafetyCommitteeMinuteService } from './safety-committee-minute.service';
import { ComponentsModule } from '../shared/components/components.module';
import { PipesModule } from '../shared/pipes/pipes.module';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        RouterModule,
        NzTableModule,
        NzModalModule,
        NzButtonModule,
        NzTagModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzDatePickerModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        FormatPurePipeModule,
        ComponentsModule,
        DirectiveModule,
        PipesModule,
        NgxsModule.forFeature([SearchesState]),
        AccountModule,
        AccountUserModule,
    ],
    exports: [],
    declarations: [
        SafetyCommitteeComponent,
        SafetyCommitteeMinutesListComponent,
        SafetyCommitteeMinuteFormComponent,
        SafetyCommitteeMinuteViewComponent,
    ],
    providers: [SafetyCommitteeMinuteService],
})
export class SafetyCommitteeModule {}
