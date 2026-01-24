import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NgxsModule } from '@ngxs/store';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { ComponentsModule } from '../shared/components/components.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { TeamAddComponent } from './team-add.component';
import { TeamEditComponent } from './team-edit.component';
import { TeamListComponent } from './team-list.component';
import { TeamComponent } from './team.component';
import { ICGroupTeamService } from './icgroup-team.service';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { NzNotificationModule } from 'ng-zorro-antd/notification';

@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        RouterModule,
        NzTableModule,
        NzButtonModule,
        NzTagModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzDatePickerModule,
        NzDividerModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        NgxMaskDirective,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        NgxsModule.forFeature([SearchesState]),
    ],
    declarations: [TeamComponent, TeamListComponent, TeamAddComponent, TeamEditComponent],
    providers: [provideNgxMask(), ICGroupTeamService],
    exports: [],
})
export class TeamModule {}
