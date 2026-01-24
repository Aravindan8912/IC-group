import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzTimePickerModule } from 'ng-zorro-antd/time-picker';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzTableModule } from 'ng-zorro-antd/table';

import { DirectiveModule } from '../shared/directives/directive.module';
import { ComponentsModule } from '../shared/components/components.module';
import { SiteStatusReportService } from './site-status-report.service';
import { SiteStatusReportFormComponent } from './site-status-report-form.component';
import { PersonnelStatusComponent } from './personnel-status.component';
import { StructuralDamageComponent } from './structural-damage.component';
import { EventUpdateReportService } from './event-update-report.service';
import { EventUpdateReportFormComponent } from './event-update-report-form.component';
import { IncidentCharacteristicsService } from './incident-characteristics.service';
import { IncidentCharacteristicsFormComponent } from './incident-characteristics-form.component';
import { IncidentCharacteristicsContactComponent } from './incident-characteristics-contact.component';
import { EmergencyResourceRequestFormComponent } from './emergency-resource-request-form.component';
import { EmergencyResourceRequestService } from './emergency-resource-request.service';
import { DamageAssessmentReportFormComponent } from './damage-assessment-report-form.component';
import { DamageAssessmentReportService } from './damage-assessment-report.service';
import { DamageAssessmentTableComponent } from './damage-assessment-table.component';

@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        NzFormModule,
        NzInputModule,
        NzButtonModule,
        NzSelectModule,
        NzDatePickerModule,
        NzTimePickerModule,
        NzCheckboxModule,
        NzRadioModule,
        NzInputNumberModule,
        NzIconModule,
        NzNotificationModule,
        NzTableModule,
        DirectiveModule,
        ComponentsModule,
    ],
    declarations: [
        SiteStatusReportFormComponent,
        PersonnelStatusComponent,
        StructuralDamageComponent,
        EventUpdateReportFormComponent,
        IncidentCharacteristicsFormComponent,
        IncidentCharacteristicsContactComponent,
        EmergencyResourceRequestFormComponent,
        DamageAssessmentReportFormComponent,
        DamageAssessmentTableComponent,
    ],
    providers: [
        SiteStatusReportService,
        EventUpdateReportService,
        IncidentCharacteristicsService,
        EmergencyResourceRequestService,
        DamageAssessmentReportService,
    ],
    exports: [
        SiteStatusReportFormComponent,
        EventUpdateReportFormComponent,
        IncidentCharacteristicsFormComponent,
        EmergencyResourceRequestFormComponent,
        DamageAssessmentReportFormComponent,
    ],
})
export class ActiveEventsModule {}
