import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { DirectiveModule } from '../shared/directives/directive.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ComponentsModule } from '../shared/components/components.module';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { EpasmContainerComponent } from './epasm-container.component';
import { EpasmHomeComponent } from './epasm-home.component';
import { SergComponent } from './guides/serg.component';
import { GuideService } from './guides/guide.service';
import { GuideSectionTemplatesListComponent } from './guides/guide-section-templates-list.component';
import { GuideSectionTemplateService } from './guides/guide-section-template.service';
import { GuideEditorModule } from './guides/editor/guide-editor.module';
import { GuideViewerModule } from './guides/viewers/guide-viewer.module';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { EmppComponent } from './guides/empp.component';
import { PepbComponent } from './guides/pepb.component';
import { PremadeGuideService } from './guides/premade-guide.service';
import { PremadeGuideUploadComponent } from './guides/premade-guide-upload.component';
import { PremadeGuideSectionComponent } from './guides/premade-guide-section.component';
import { NzUploadModule } from 'ng-zorro-antd/upload';

@NgModule({
    imports: [
        CommonModule,
        RouterModule,
        FormatPurePipeModule,
        FormsModule,
        ReactiveFormsModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzIconModule,
        NzButtonModule,
        NzDividerModule,
        NzModalModule,
        NzSpinModule,
        NzToolTipModule,
        NzTableModule,
        NzTagModule,
        NzNotificationModule,
        NzPopconfirmModule,
        NzAlertModule,
        NzDropDownModule,
        NzMenuModule,
        NzUploadModule,
        DirectiveModule,
        ComponentsModule,
        DragDropModule,
        GuideEditorModule,
        GuideViewerModule,
    ],
    declarations: [
        EpasmContainerComponent,
        EpasmHomeComponent,
        SergComponent,
        GuideSectionTemplatesListComponent,
        EmppComponent,
        PepbComponent,
        PremadeGuideUploadComponent,
        PremadeGuideSectionComponent,
    ],
    providers: [GuideService, GuideSectionTemplateService, PremadeGuideService],
    exports: [],
})
export class EpasmModule {}
