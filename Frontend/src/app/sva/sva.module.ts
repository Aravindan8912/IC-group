import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgxsModule } from '@ngxs/store';
import { SvaRoutingModule } from './sva-routing.module';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzMessageModule } from 'ng-zorro-antd/message';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { ComponentsModule } from '../shared/components/components.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { PipesModule } from '../shared/pipes/pipes.module';
import { SearchesState } from '../shared/states/search.state';
import { AccountModule } from '../account/account.module';

import { SvaComponent } from './sva.component';
import { SvaListComponent } from './sva-list.component';
import { SvaCreateComponent } from './sva-create.component';
import { SvaOverviewComponent } from './sva-overview.component';
import { SvaSurveyComponent } from './sva-survey.component';
import { SvaService } from './sva.service';

@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        RouterModule,
        SvaRoutingModule,
        NzTableModule,
        NzButtonModule,
        NzTagModule,
        NzFormModule,
        NzInputModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        NzRadioModule,
        NzCardModule,
        NzModalModule,
        NzSelectModule,
        NzDatePickerModule,
        NzInputNumberModule,
        NzMessageModule,
        NzSpinModule,
        NzToolTipModule,
        NzDividerModule,
        NzTabsModule,
        NzCheckboxModule,
        NzDropDownModule,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        PipesModule,
        NgxsModule.forFeature([SearchesState]),
        AccountModule,
    ],
    declarations: [SvaComponent, SvaListComponent, SvaCreateComponent, SvaOverviewComponent, SvaSurveyComponent],
    providers: [SvaService],
})
export class SvaModule {}
