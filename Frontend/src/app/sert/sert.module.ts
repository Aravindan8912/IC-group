import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { NgxsModule } from '@ngxs/store';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzCollapseModule } from 'ng-zorro-antd/collapse';
import { NzAutocompleteModule } from 'ng-zorro-antd/auto-complete';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { NgxMaskDirective } from 'ngx-mask';
import { ComponentsModule } from '../shared/components/components.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { SertComponent } from './sert.component';
import { SertRoleService } from './sert-role.service';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { PipesModule } from '../shared/pipes/pipes.module';
import { SertRoleListComponent } from './sert-role-list.component';
import { SertService } from './sert.service';
import { SertTeamComponent } from './sert-team.component';
import { SertTeamUserComponent } from './sert-team-user.component';
import { RosterModule } from '../roster/roster.module';
import { AccountModule } from '../account/account.module';
import { SertRoleImportComponent } from './sert-role-import.component';
import { SertMasterListComponent } from './sert-master-list.component';
import { SertRoleMembersComponent } from './sert-role-members.component';
import { NzPopoverModule } from 'ng-zorro-antd/popover';
import { MarkdownModule } from 'ngx-markdown';
import { SertOrganizationChartService } from './sert-organization-chart.service';
import { SertPositionValidationService } from './sert-position-validation.service';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { SertOrganizationChartComponent } from './sert-organization-chart/sert-organization-chart.component';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';

@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        RouterModule,
        DragDropModule,
        NzTableModule,
        NzButtonModule,
        NzTagModule,
        NzFormModule,
        NzInputModule,
        NzIconModule,
        NzPopconfirmModule,
        NzPopoverModule,
        NzNotificationModule,
        NzDividerModule,
        NzCollapseModule,
        NzAutocompleteModule,
        NzTabsModule,
        NzToolTipModule,
        NzSelectModule,
        NzModalModule,
        NgxMaskDirective,
        MarkdownModule.forChild(),
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        PipesModule,
        RosterModule,
        NgxsModule.forFeature([SearchesState]),
        AccountModule,
    ],
    exports: [SertOrganizationChartComponent],
    declarations: [
        SertComponent,
        SertRoleListComponent,
        SertTeamComponent,
        SertTeamUserComponent,
        SertRoleImportComponent,
        SertMasterListComponent,
        SertRoleMembersComponent,
        SertOrganizationChartComponent,
    ],
    providers: [SertRoleService, SertService, SertOrganizationChartService, SertPositionValidationService],
})
export class SertModule {}
