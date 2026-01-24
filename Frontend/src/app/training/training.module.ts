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
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { AccountModule } from '../account/account.module';
import { AccountUserModule } from '../account-user/account-user.module';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { TrainingComponent } from './training.component';
import { TrainingService } from './training.service';
import { TrainingFormComponent } from './training-form.component';
import { TrainingFormViewComponent } from './training-form-view.component';
import { TrainingsListComponent } from './training-list.component';
import { NzTimePickerModule } from 'ng-zorro-antd/time-picker';
import { ComponentsModule } from '../shared/components/components.module';
import { ICGroupTeamService } from '../icgroup-team/icgroup-team.service';
import { ParticipantsImportComponent } from './participants-import.component';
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
        NzTimePickerModule,
        NzIconModule,
        NzPopconfirmModule,
        NzAlertModule,
        NzNotificationModule,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        PipesModule,
        NgxsModule.forFeature([SearchesState]),
        AccountModule,
        AccountUserModule,
    ],
    exports: [],
    declarations: [
        TrainingComponent,
        TrainingsListComponent,
        TrainingFormComponent,
        TrainingFormViewComponent,
        ParticipantsImportComponent,
    ],
    providers: [TrainingService, ICGroupTeamService],
})
export class TrainingModule {}
