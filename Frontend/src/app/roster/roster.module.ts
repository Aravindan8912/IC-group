import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgxsModule } from '@ngxs/store';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { NgxMaskDirective } from 'ngx-mask';
import { ComponentsModule } from '../shared/components/components.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { RosterComponent } from './roster.component';
import { RosterListComponent } from './roster-list.component';
import { RosterService } from './roster.service';
import { RosterAddComponent } from './roster-add.component';
import { AccountModule } from '../account/account.module';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { RosterEditComponent } from './roster-edit.component';
import { AccountUserModule } from '../account-user/account-user.module';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { RosterImportComponent } from './roster-import.component';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { PipesModule } from '../shared/pipes/pipes.module';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { RosterViewComponent } from './roster-view.component';
import { RosterPhotosComponent } from './roster-photos.component';
import { UserPhotoService } from './user-photo.service';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { StaffRoleListComponent } from './staff-role-list.component';
import { StaffRoleService } from './staff-role.service';
import { StaffRoleImportComponent } from './staff-role-import.component';
import { StaffPositionListComponent } from './staff-position-list.component';
import { StaffPositionImportComponent } from './staff-position-import.component';
import { StaffPositionService } from './staff-position.service';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzProgressModule } from 'ng-zorro-antd/progress';
import { RosterInfoComponent } from './roster-info.component';
import { SafetyStarModule } from '../safety-star/safety-star.module';

@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        RouterModule,
        NzTableModule,
        NzButtonModule,
        NzDropDownModule,
        NzTagModule,
        NzToolTipModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzRadioModule,
        NzDatePickerModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        NzDividerModule,
        NzModalModule,
        NzStepsModule,
        NzEmptyModule,
        NzUploadModule,
        NzAlertModule,
        NzProgressModule,
        NgxMaskDirective,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        PipesModule,
        NgxsModule.forFeature([SearchesState]),
        AccountModule,
        AccountUserModule,
        SafetyStarModule,
    ],
    exports: [RosterInfoComponent],
    declarations: [
        RosterComponent,
        RosterListComponent,
        RosterAddComponent,
        RosterEditComponent,
        RosterImportComponent,
        RosterViewComponent,
        RosterPhotosComponent,
        StaffRoleListComponent,
        StaffRoleImportComponent,
        StaffPositionListComponent,
        StaffPositionImportComponent,
        RosterInfoComponent,
    ],
    providers: [RosterService, UserPhotoService, StaffRoleService, StaffPositionService],
})
export class RosterModule {}
