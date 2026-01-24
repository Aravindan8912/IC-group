import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { DirectiveModule } from '../shared/directives/directive.module';
import { PipesModule } from '../shared/pipes/pipes.module';
import { ReportService } from './report.service';
import { ReportComponent } from './report.component';
import { ReportListComponent } from './report-list.component';
import { ReportTrainingSessionsComponent } from './training-sessions.component';
import { TrainingService } from '../training/training.service';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { TrainingViewComponent } from './views/training-view.component';
import { ReportDrillsComponent } from './drills.component';
import { DrillViewComponent } from './views/drill-view.component';
import { ReportSafetyCommitteeComponent } from './safety-committee.component';
import { MinuteViewComponent } from './views/minute-view.component';
import { ParticipantsWithoutCertificateComponent } from './participants-without-certificate.component';
import { CertificationsWithoutTrainingComponent } from './certifications-without-training.component';
import { DataExceptionReportComponent } from './data-exception-report.component';
import { TrainingExceptionReportComponent } from './training-exception-report.component';
import { NzProgressModule } from 'ng-zorro-antd/progress';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';

@NgModule({
    imports: [
        CommonModule,
        RouterModule,
        FormsModule,
        NzFormModule,
        NzTableModule,
        NzButtonModule,
        NzInputModule,
        NzSelectModule,
        NzDropDownModule,
        NzDatePickerModule,
        NzRadioModule,
        NzIconModule,
        NzTagModule,
        NzNotificationModule,
        NzModalModule,
        NzProgressModule,
        NzToolTipModule,
        PipesModule,
        DirectiveModule,
        FormatPurePipeModule,
    ],
    declarations: [
        ReportComponent,
        ReportListComponent,
        ReportTrainingSessionsComponent,
        TrainingViewComponent,
        ReportDrillsComponent,
        DrillViewComponent,
        ReportSafetyCommitteeComponent,
        MinuteViewComponent,
        ParticipantsWithoutCertificateComponent,
        CertificationsWithoutTrainingComponent,
        DataExceptionReportComponent,
        TrainingExceptionReportComponent,
    ],
    exports: [],
    providers: [ReportService, TrainingService],
})
export class ReportsModule {}
