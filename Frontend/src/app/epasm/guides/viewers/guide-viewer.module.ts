import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzCarouselModule } from 'ng-zorro-antd/carousel';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { PipesModule } from 'src/app/shared/pipes/pipes.module';
import { GuideViewerComponent } from './guide-viewer.component';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { CoverPageViewerComponent } from './cover-page-viewer.component';
import { ContentPageViewerComponent } from './content-page-viewer.component';
import { MapPageViewerComponent } from './map-page-viewer.component';
import { EmergencyNumbersViewerComponent } from './emergency-numbers-viewer.component';
import { EmergencySignalsViewerComponent } from './emergency-signals-viewer.component';
import { SertChartViewerComponent } from './sert-chart-viewer.component';
import { GuideEditorModule } from '../editor/guide-editor.module';
import { ContentPageViewerAdminComponent } from './content-page-viewer-admin.component';
import { EmergencyNumberService } from 'src/app/emergency-number/emergency-number.service';
import { SignalService } from 'src/app/signal/signal.service';
import { MapService } from 'src/app/maps/map.service';
import { SertOrganizationChartService } from 'src/app/sert/sert-organization-chart.service';
import { SertRoleService } from 'src/app/sert/sert-role.service';
import { RosterService } from 'src/app/roster/roster.service';
import { SertChartRendererService } from './sert-chart-renderer.service';
import { EmppViewerComponent } from './empp-viewer.component';
import { EmergencyMapContentPageViewerAdminComponent } from './em-content-page-viewer-admin.component';
import { EmergencyMapContentPageViewerComponent } from './em-content-page-viewer.component';
import { EmergencyMapPosterPageViewerComponent } from './em-poster-page-viewer.component';
import { MapsModule } from '../../../maps/maps.module';
import { PepbViewerComponent } from './pepb-viewer.component';
import { ParentEmergencyContentPageViewerAdminComponent } from './pe-content-page-viewer-admin.component';
import { ParentEmergencyContentPageViewerComponent } from './pe-content-page-viewer.component';
import { ParentEmergencyCoverPageViewerComponent } from './pe-cover-page-viewer.component';
import { GuideImageSecureDirective } from './guide-image-secure.directive';

@NgModule({
    declarations: [
        GuideViewerComponent,
        BaseSectionViewerComponent,
        CoverPageViewerComponent,
        ContentPageViewerComponent,
        MapPageViewerComponent,
        EmergencyNumbersViewerComponent,
        EmergencySignalsViewerComponent,
        SertChartViewerComponent,
        ContentPageViewerAdminComponent,
        EmppViewerComponent,
        EmergencyMapContentPageViewerAdminComponent,
        EmergencyMapContentPageViewerComponent,
        EmergencyMapPosterPageViewerComponent,
        PepbViewerComponent,
        ParentEmergencyContentPageViewerAdminComponent,
        ParentEmergencyContentPageViewerComponent,
        ParentEmergencyCoverPageViewerComponent,
        GuideImageSecureDirective,
    ],
    imports: [
        CommonModule,
        FormsModule,
        NzButtonModule,
        NzIconModule,
        NzNotificationModule,
        NzSpinModule,
        NzModalModule,
        NzTableModule,
        NzCarouselModule,
        NzDividerModule,
        NzSelectModule,
        NzUploadModule,
        DragDropModule,
        GuideEditorModule,
        PipesModule,
        MapsModule,
    ],
    providers: [
        EmergencyNumberService,
        SignalService,
        MapService,
        SertOrganizationChartService,
        SertRoleService,
        RosterService,
        SertChartRendererService,
    ],
    exports: [
        GuideViewerComponent,
        CoverPageViewerComponent,
        ContentPageViewerComponent,
        MapPageViewerComponent,
        EmergencyNumbersViewerComponent,
        EmergencySignalsViewerComponent,
        SertChartViewerComponent,
        ContentPageViewerAdminComponent,
        EmppViewerComponent,
        EmergencyMapContentPageViewerComponent,
        EmergencyMapPosterPageViewerComponent,
        PepbViewerComponent,
        ParentEmergencyContentPageViewerComponent,
        ParentEmergencyCoverPageViewerComponent,
    ],
})
export class GuideViewerModule {}
