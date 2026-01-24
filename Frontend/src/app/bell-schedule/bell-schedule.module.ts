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
import { NzTableModule } from 'ng-zorro-antd/table';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { AccountModule } from '../account/account.module';
import { ComponentsModule } from '../shared/components/components.module';
import { BellScheduleService } from './bell-schedule.service';
import { BellScheduleComponent } from './bell-schedule.component';
import { BellScheduleEmptyComponent } from './bell-schedule-empty.component';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { BellScheduleEditComponent } from './bell-schedule-edit.component';
import { BellScheduleViewComponent } from './bell-schedule-view.component';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { ScheduleEditComponent } from './schedule-edit.component';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { PipesModule } from '../shared/pipes/pipes.module';
import { BellScheduleImportComponent } from './bell-schedule-import.component';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { AccountCalendarService } from './account-calendar.service';
import { AnnualCalendarComponent } from './annual-calendar.component';
import { AnnualCalendarImportComponent } from './annual-calendar-import.component';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        ReactiveFormsModule,
        RouterModule,
        NzEmptyModule,
        NzTableModule,
        NzButtonModule,
        NzDropDownModule,
        NzDividerModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        NzStepsModule,
        NzUploadModule,
        NgxMaskDirective,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        PipesModule,
        NgxsModule.forFeature([SearchesState]),
        AccountModule,
    ],
    exports: [],
    declarations: [
        BellScheduleComponent,
        BellScheduleEmptyComponent,
        BellScheduleEditComponent,
        BellScheduleViewComponent,
        ScheduleEditComponent,
        BellScheduleImportComponent,
        AnnualCalendarComponent,
        AnnualCalendarImportComponent,
    ],
    providers: [provideNgxMask(), BellScheduleService, AccountCalendarService],
})
export class BellScheduleModule {}
