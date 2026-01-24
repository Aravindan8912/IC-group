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
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { NzProgressModule } from 'ng-zorro-antd/progress';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { AccountModule } from '../account/account.module';
import { AccountUserModule } from '../account-user/account-user.module';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { MapsComponent } from './maps.component';
import { ComponentsModule } from '../shared/components/components.module';
import { MapService } from './map.service';
import { MapsListComponent } from './map-list.component';
import { MapFormComponent } from './map-form.component';
import { MapPreviewComponent } from './map-preview.component';
import { NzPaginationModule } from 'ng-zorro-antd/pagination';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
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
        NzTagModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        NzAlertModule,
        NzUploadModule,
        NzProgressModule,
        NzPaginationModule,
        NzDropDownModule,
        NzSpinModule,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        NgxsModule.forFeature([SearchesState]),
        AccountModule,
        AccountUserModule,
    ],
    exports: [MapFormComponent, MapPreviewComponent],
    declarations: [MapsComponent, MapsListComponent, MapFormComponent, MapPreviewComponent],
    providers: [MapService],
})
export class MapsModule {}
