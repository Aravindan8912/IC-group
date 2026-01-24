import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgxsModule } from '@ngxs/store';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { NgxMaskDirective } from 'ngx-mask';
import { ComponentsModule } from '../shared/components/components.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { EmergencyNumberComponent } from './emergency-number.component';
import { EmergencyNumberService } from './emergency-number.service';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { PipesModule } from '../shared/pipes/pipes.module';
import { EmergencyNumberListComponent } from './emergency-number-list.component';
import { EmergencyNumberAddComponent } from './emergency-number-add.component';
import { EmergencyNumberEditComponent } from './emergency-number-edit.component';
import { AccountModule } from '../account/account.module';
import { EmergencyNumberImportComponent } from './emergency-number-import.component';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';

@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        RouterModule,
        NzTableModule,
        NzButtonModule,
        NzTagModule,
        NzFormModule,
        NzInputModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        NzDividerModule,
        NzDropDownModule,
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
        EmergencyNumberComponent,
        EmergencyNumberListComponent,
        EmergencyNumberAddComponent,
        EmergencyNumberEditComponent,
        EmergencyNumberImportComponent,
    ],
    providers: [EmergencyNumberService],
})
export class EmergencyNumberModule {}
