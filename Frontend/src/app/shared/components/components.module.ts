import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDrawerModule } from 'ng-zorro-antd/drawer';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzPopoverModule } from 'ng-zorro-antd/popover';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzProgressModule } from 'ng-zorro-antd/progress';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { ToolbarComponent } from './toolbar.component';
import { PasswordFieldComponent } from './password-field.component';
import { AddressComponent } from './address.component';
import { TelephonesComponent } from './telephones.component';
import { NgxMaskDirective, provideNgxMask } from 'ngx-mask';
import { EmailsComponent } from './emails.component';
import { AddressesComponent } from './addresses.component';
import { StaffTypeComponent } from './staff-type.component';
import { StaffPositionComponent } from './staff-position.component';
import { FileUploadComponent } from './file-upload.component';
import { MultiFileUploadComponent } from './multi-file-upload.component';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { PipesModule } from '../pipes/pipes.module';
import { CertificationComponent } from './certification.component';
import { GoogleMapsModule } from '@angular/google-maps';
import { AppMapViewComponent } from './app-map-view.component';
import { WeekdaysSelectorComponent } from './weekdays-selector.component';
import { InlineEditComponent } from './inline-edit.component';
import { WeekdaysViewComponent } from './weekdays-view.component';
import { AddressViewComponent } from './address-view.component';
import { UserAddressComponent } from './user-address.component';
import { ImportDataComponent } from './import-data.component';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzAutocompleteModule } from 'ng-zorro-antd/auto-complete';
import { NzListModule } from 'ng-zorro-antd/list';
import { ParticipantsComponent } from './participants.component';
import { UsMapComponent } from './us-map.component';
import { ExternalUsersComponent } from './external-users.component';
import { ValidateDataComponent } from './validate-data.component';
import { TextArrayComponent } from './text-array.component';
import { CheckboxGroupComponent } from './checkbox-group.component';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { TelephoneComponent } from './telephone.component';

@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        NzFormModule,
        NzInputModule,
        NzInputNumberModule,
        NzButtonModule,
        NzCheckboxModule,
        NzDatePickerModule,
        NzIconModule,
        NzSelectModule,
        NzRadioModule,
        NzDrawerModule,
        NzFormModule,
        NzDividerModule,
        NzPopoverModule,
        NzUploadModule,
        NzModalModule,
        NzStepsModule,
        NzEmptyModule,
        NzTableModule,
        NzAutocompleteModule,
        NzListModule,
        NzTagModule,
        NzProgressModule,
        NzAlertModule,
        NzToolTipModule,
        NzTabsModule,
        NgxMaskDirective,
        GoogleMapsModule,
        PipesModule,
    ],
    declarations: [
        ToolbarComponent,
        PasswordFieldComponent,
        AddressComponent,
        TelephonesComponent,
        EmailsComponent,
        AddressesComponent,
        StaffTypeComponent,
        StaffPositionComponent,
        FileUploadComponent,
        MultiFileUploadComponent,
        CertificationComponent,
        AppMapViewComponent,
        WeekdaysSelectorComponent,
        InlineEditComponent,
        WeekdaysViewComponent,
        AddressViewComponent,
        UserAddressComponent,
        ImportDataComponent,
        ParticipantsComponent,
        UsMapComponent,
        ExternalUsersComponent,
        ValidateDataComponent,
        TextArrayComponent,
        CheckboxGroupComponent,
        TelephoneComponent,
    ],
    providers: [provideNgxMask()],
    exports: [
        ToolbarComponent,
        PasswordFieldComponent,
        AddressComponent,
        TelephonesComponent,
        EmailsComponent,
        AddressesComponent,
        FileUploadComponent,
        MultiFileUploadComponent,
        CertificationComponent,
        AppMapViewComponent,
        WeekdaysSelectorComponent,
        InlineEditComponent,
        WeekdaysViewComponent,
        AddressViewComponent,
        UserAddressComponent,
        ImportDataComponent,
        ParticipantsComponent,
        UsMapComponent,
        ExternalUsersComponent,
        ValidateDataComponent,
        TextArrayComponent,
        CheckboxGroupComponent,
        TelephoneComponent,
    ],
})
export class ComponentsModule {}
