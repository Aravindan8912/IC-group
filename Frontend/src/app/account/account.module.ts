import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AccountListComponent } from './account-list.component';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { ComponentsModule } from '../shared/components/components.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { AccountAddComponent } from './account-add.component';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { AccountComponent } from './account.component';
import { RouterModule } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { AccountUserModule } from '../account-user/account-user.module';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { AccountEditComponent } from './account-edit.component';
import { AccountImportComponent } from './account-import.component';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { PipesModule } from '../shared/pipes/pipes.module';
import { AccountViewComponent } from './account-view.component';
import { AccountViewInfoComponent } from './account-view-info.component';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { AccountContainerComponent } from './account-container.component';
import { AccountStatusComponent } from './account-status.component';
import { MarkAsCompleteComponent } from './mark-as-complete.component';
import { NgxsModule } from '@ngxs/store';
import { AccountState, ClientState } from './account.state';
import { AccountWalkthroughComponent } from './account-walkthrough.component';
import { SchoolInfoContainerComponent } from './school-info-container.component';
import { AccountHomeComponent } from './account-home.component';
@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        RouterModule,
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
        NzModalModule,
        ComponentsModule,
        DirectiveModule,
        PipesModule,
        AccountUserModule,
        NgxsModule.forFeature([AccountState, ClientState]),
    ],
    declarations: [
        AccountComponent,
        AccountListComponent,
        AccountAddComponent,
        AccountEditComponent,
        AccountImportComponent,
        AccountViewComponent,
        AccountViewInfoComponent,
        AccountContainerComponent,
        AccountStatusComponent,
        MarkAsCompleteComponent,
        AccountWalkthroughComponent,
        SchoolInfoContainerComponent,
        AccountHomeComponent,
    ],
    providers: [],
    exports: [MarkAsCompleteComponent, AccountViewInfoComponent],
})
export class AccountModule {}
