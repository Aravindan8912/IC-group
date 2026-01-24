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
import { AccountModule } from '../account/account.module';
import { AccountUserModule } from '../account-user/account-user.module';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { DrillsComponent } from './drills.component';
import { DrillRecordService } from './drill-record.service';
import { DrillRecordFormComponent } from './drill-record-form.component';
import { DrillRecordsListComponent } from './drill-record-list.component';
import { DrillRecordViewComponent } from './drill-record-view.component';
import { DrillScoreInputComponent } from './drill-score-input.component';
import { NzTimePickerModule } from 'ng-zorro-antd/time-picker';
import { ComponentsModule } from '../shared/components/components.module';
import { PipesModule } from '../shared/pipes/pipes.module';
import { CohortListComponent } from './cohort-list.component';
import { CohortFormComponent } from './cohort-form.component';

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
        DrillsComponent,
        DrillRecordsListComponent,
        DrillRecordFormComponent,
        DrillRecordViewComponent,
        DrillScoreInputComponent,
        CohortListComponent,
        CohortFormComponent,
    ],
    providers: [DrillRecordService],
})
export class DrillsModule {}
