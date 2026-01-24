import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';
import { SiteStatusReportFormComponent } from '../active-events/site-status-report-form.component';
import { EventUpdateReportFormComponent } from '../active-events/event-update-report-form.component';
import { IncidentCharacteristicsFormComponent } from '../active-events/incident-characteristics-form.component';
import { EmergencyResourceRequestFormComponent } from '../active-events/emergency-resource-request-form.component';
import { DamageAssessmentReportFormComponent } from '../active-events/damage-assessment-report-form.component';
import { ReportFormUpdated } from '../models/event';
import { SiteStatusReport } from '../models/site-status-report';
import { EventUpdateReport } from '../models/event-update-report';
import { IncidentCharacteristics } from '../models/incident-characteristics';
import { EmergencyResourceRequest } from '../models/emergency-resource-request';
import { DamageAssessmentReport } from '../models/damage-assessment-report';

@Component({
    selector: 'app-create-form-menu',
    templateUrl: './create-form-menu.component.html',
})
export class CreateFormMenuComponent {
    @Input() canCreateUpdateForms = true;
    @Input() eventId!: number;
    @Input() accountId!: number;
    @Input() incidentCommanderId: number | undefined = undefined;

    @Output() reportUpdated = new EventEmitter<ReportFormUpdated>();

    constructor(private modalService: NzModalService) {}

    openSiteStatusReportForm(): void {
        this.modalService
            .create({
                nzTitle: 'Site Status Report',
                nzContent: SiteStatusReportFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: { height: '85vh', overflow: 'auto', padding: '0' },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: {
                    id: null,
                    eventId: this.eventId,
                    accountId: this.accountId,
                    incidentCommanderId: this.incidentCommanderId,
                    canCreateUpdateForms: this.canCreateUpdateForms,
                },
            })
            .afterClose.subscribe((reportData: SiteStatusReport | undefined | null) => {
                if (reportData) {
                    this.reportUpdated.emit({ updatedType: 'siteStatus', updatedReport: reportData });
                }
            });
    }

    openEventUpdateReportForm(): void {
        this.modalService
            .create({
                nzTitle: 'Event Update Report',
                nzContent: EventUpdateReportFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: { height: '85vh', overflow: 'auto', padding: '0' },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: { id: null, eventId: this.eventId, accountId: this.accountId, canCreateUpdateForms: this.canCreateUpdateForms },
            })
            .afterClose.subscribe((reportData: EventUpdateReport | undefined | null) => {
                if (reportData) {
                    this.reportUpdated.emit({ updatedType: 'eventUpdate', updatedReport: reportData });
                }
            });
    }

    openIncidentCharacteristicsForm(): void {
        this.modalService
            .create({
                nzTitle: 'Incident Characteristics',
                nzContent: IncidentCharacteristicsFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: { height: '85vh', overflow: 'auto', padding: '0' },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: { id: null, eventId: this.eventId, accountId: this.accountId, canCreateUpdateForms: this.canCreateUpdateForms },
            })
            .afterClose.subscribe((reportData: IncidentCharacteristics | undefined | null) => {
                if (reportData) {
                    this.reportUpdated.emit({ updatedType: 'incidentCharacteristics', updatedReport: reportData });
                }
            });
    }

    openEmergencyResourceRequestForm(): void {
        this.modalService
            .create({
                nzTitle: 'School Emergency Resource Request',
                nzContent: EmergencyResourceRequestFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: { height: '85vh', overflow: 'auto', padding: '0' },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: { id: null, eventId: this.eventId, accountId: this.accountId, canCreateUpdateForms: this.canCreateUpdateForms },
            })
            .afterClose.subscribe((reportData: EmergencyResourceRequest | undefined | null) => {
                if (reportData) {
                    this.reportUpdated.emit({ updatedType: 'emergencyResource', updatedReport: reportData });
                }
            });
    }

    openDamageAssessmentReportForm(): void {
        this.modalService
            .create({
                nzTitle: 'Damage Assessment Report',
                nzContent: DamageAssessmentReportFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: { height: '85vh', overflow: 'auto', padding: '0' },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: { id: null, eventId: this.eventId, accountId: this.accountId, canCreateUpdateForms: this.canCreateUpdateForms },
            })
            .afterClose.subscribe((reportData: DamageAssessmentReport | undefined | null) => {
                if (reportData) {
                    this.reportUpdated.emit({ updatedType: 'damageAssessment', updatedReport: reportData });
                }
            });
    }
}
