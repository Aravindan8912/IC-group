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
import { NzModalModule } from 'ng-zorro-antd/modal';
import { ComponentsModule } from '../shared/components/components.module';
import { ResourcesComponent } from './resources.component';
import { ResourcesListComponent } from './resources-list.component';
import { ResourceFormComponent } from './resource-form.component';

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
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        NgxsModule.forFeature([SearchesState]),
    ],
    exports: [],
    declarations: [ResourcesComponent, ResourcesListComponent, ResourceFormComponent],
    providers: [],
})
export class ResourcesModule {}
