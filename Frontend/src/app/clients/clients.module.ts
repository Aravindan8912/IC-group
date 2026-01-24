import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { ClientsComponent } from './clients.component';
import { RouterModule } from '@angular/router';
import { ClientsListComponent } from './clients-list.component';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzMessageModule } from 'ng-zorro-antd/message';
import { ComponentsModule } from '../shared/components/components.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { PipesModule } from '../shared/pipes/pipes.module';
import { ClientAddComponent } from './client-add.component';
import { AccountUserModule } from '../account-user/account-user.module';
import { ClientViewComponent } from './client-view.component';
import { ClientEditComponent } from './client-edit.component';
import { ClientDetailComponent } from './client-detail.component';
import { SchoolStatusComponent } from './school-status.component';
import { ClientContainerComponent } from './client-container.component';
import { ClientAccountStatusComponent } from './client-account-status.component';
import { ClientWalkthroughComponent } from './client-walkthrough.component';
import { ClientStatusComponent } from './client-status.component';
import { ClientHomeComponent } from './client-home.component';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { SISModule } from '../sis-client/sis.module';

@NgModule({
    imports: [
        CommonModule,
        RouterModule,
        ReactiveFormsModule,
        FormsModule,
        NzTableModule,
        NzButtonModule,
        NzTagModule,
        NzPopconfirmModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzRadioModule,
        NzIconModule,
        NzDividerModule,
        NzEmptyModule,
        NzUploadModule,
        NzStepsModule,
        NzMenuModule,
        NzTabsModule,
        NzDatePickerModule,
        NzMessageModule,
        NzSpinModule,
        NzAlertModule,
        NzInputNumberModule,
        NzModalModule,
        NzToolTipModule,
        NzDropDownModule,
        ComponentsModule,
        DirectiveModule,
        PipesModule,
        AccountUserModule,
        SISModule,
    ],
    declarations: [
        ClientsComponent,
        ClientsListComponent,
        ClientAddComponent,
        ClientViewComponent,
        ClientEditComponent,
        ClientDetailComponent,
        SchoolStatusComponent,
        ClientContainerComponent,
        ClientAccountStatusComponent,
        ClientWalkthroughComponent,
        ClientStatusComponent,
        ClientHomeComponent,
    ],
    providers: [],
    exports: [],
})
export class ClientsModule {}
