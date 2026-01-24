import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { QuillModule } from 'ngx-quill';

import { BaseSectionEditorComponent } from './base-section-editor.component';
import { CoverPageEditorComponent } from './cover-page-editor.component';
import { ContentPageEditorComponent } from './content-page-editor.component';
import { MapPageEditorComponent } from './map-page-editor.component';
import { EmergencyNumbersEditorComponent } from './emergency-numbers-editor.component';
import { ContentPageEditorAdminComponent } from './content-page-editor-admin.component';
import { EmergencyMapContentPageEditorAdminComponent } from './em-content-page-editor-admin.component';
import { EmergencyMapContentPageEditorComponent } from './em-content-page-editor.component';
import { ParentEmergencyContentPageEditorAdminComponent } from './pe-content-page-editor-admin.component';
import { ParentEmergencyContentPageEditorComponent } from './pe-content-page-editor.component';
import { ParentEmergencyCoverPageEditorComponent } from './pe-cover-page-editor.component';
import { ParentEmergencyPhotoUploadComponent } from './pe-photo-upload.component';
import { NzCarouselModule } from 'ng-zorro-antd/carousel';
import { NzTabsModule } from 'ng-zorro-antd/tabs';

@NgModule({
    declarations: [
        BaseSectionEditorComponent,
        CoverPageEditorComponent,
        ContentPageEditorComponent,
        MapPageEditorComponent,
        EmergencyNumbersEditorComponent,
        ContentPageEditorAdminComponent,
        EmergencyMapContentPageEditorAdminComponent,
        EmergencyMapContentPageEditorComponent,
        ParentEmergencyContentPageEditorAdminComponent,
        ParentEmergencyContentPageEditorComponent,
        ParentEmergencyCoverPageEditorComponent,
        ParentEmergencyPhotoUploadComponent,
    ],
    imports: [
        CommonModule,
        FormsModule,
        NzButtonModule,
        NzInputModule,
        NzSelectModule,
        NzDatePickerModule,
        NzUploadModule,
        NzIconModule,
        NzTableModule,
        NzPopconfirmModule,
        NzSwitchModule,
        NzAlertModule,
        NzCarouselModule,
        NzTabsModule,
        QuillModule,
    ],
    exports: [ContentPageEditorAdminComponent],
})
export class GuideEditorModule {}
