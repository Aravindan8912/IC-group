import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { forkJoin } from 'rxjs';
import { NzModalService } from 'ng-zorro-antd/modal';
import { SiteStatusReportFormComponent } from '../active-events/site-status-report-form.component';
import { EventUpdateReportFormComponent } from '../active-events/event-update-report-form.component';
import { IncidentCharacteristicsFormComponent } from '../active-events/incident-characteristics-form.component';
import { EmergencyResourceRequestFormComponent } from '../active-events/emergency-resource-request-form.component';
import { DamageAssessmentReportFormComponent } from '../active-events/damage-assessment-report-form.component';
import { SiteStatusReportService } from '../active-events/site-status-report.service';
import { EventUpdateReportService } from '../active-events/event-update-report.service';
import { IncidentCharacteristicsService } from '../active-events/incident-characteristics.service';
import { EmergencyResourceRequestService } from '../active-events/emergency-resource-request.service';
import { DamageAssessmentReportService } from '../active-events/damage-assessment-report.service';
import { SiteStatusReport } from '../models/site-status-report';
import { EventUpdateReport } from '../models/event-update-report';
import { IncidentCharacteristics } from '../models/incident-characteristics';
import { EmergencyResourceRequest } from '../models/emergency-resource-request';
import { DamageAssessmentReport } from '../models/damage-assessment-report';
import { ReportFormUpdated } from '../models/event';

@Component({
    selector: 'app-fill-form-menu',
    templateUrl: './fill-form-menu.component.html',
})
export class FillFormMenuComponent implements OnInit {
    @Input() canCreateUpdateForms = true;
    @Input() eventId!: number;
    @Input() accountId!: number;
    @Input() incidentCommanderId: number | undefined = undefined;

    @Output() reportUpdated = new EventEmitter<ReportFormUpdated>();

    siteStatusReports: SiteStatusReport[] = [];
    eventUpdateReports: EventUpdateReport[] = [];
    incidentCharacteristicsReports: IncidentCharacteristics[] = [];
    emergencyResourceRequests: EmergencyResourceRequest[] = [];
    damageAssessmentReports: DamageAssessmentReport[] = [];

    constructor(
        private modalService: NzModalService,
        private ssrService: SiteStatusReportService,
        private eurService: EventUpdateReportService,
        private icService: IncidentCharacteristicsService,
        private errService: EmergencyResourceRequestService,
        private darService: DamageAssessmentReportService
    ) {}

    ngOnInit(): void {
        forkJoin([
            this.ssrService.getSiteStatusReports(this.accountId, this.eventId),
            this.eurService.getEventUpdateReports(this.accountId, this.eventId),
            this.icService.getIncidentCharacteristicsReports(this.accountId, this.eventId),
            this.errService.getEmergencyResourceRequests(this.accountId, this.eventId),
            this.darService.getDamageAssessmentReports(this.accountId, this.eventId),
        ]).subscribe({
            next: ([
                siteStatusReports,
                eventUpdateReports,
                incidentCharacteristicsReports,
                emergencyResourceRequests,
                damageAssessmentReports,
            ]) => {
                this.siteStatusReports = siteStatusReports;
                this.eventUpdateReports = eventUpdateReports;
                this.incidentCharacteristicsReports = incidentCharacteristicsReports;
                this.emergencyResourceRequests = emergencyResourceRequests;
                this.damageAssessmentReports = damageAssessmentReports;
            },
        });
    }

    updateReport(reportFormUpdated: ReportFormUpdated): void {
        if (reportFormUpdated.updatedType === 'siteStatus') {
            const index = this.siteStatusReports.findIndex(r => r.id === reportFormUpdated.updatedReport.id);
            if (index !== -1) {
                this.siteStatusReports[index] = reportFormUpdated.updatedReport as SiteStatusReport;
            } else {
                this.siteStatusReports.push(reportFormUpdated.updatedReport as SiteStatusReport);
            }
        } else if (reportFormUpdated.updatedType === 'eventUpdate') {
            const index = this.eventUpdateReports.findIndex(r => r.id === reportFormUpdated.updatedReport.id);
            if (index !== -1) {
                this.eventUpdateReports[index] = reportFormUpdated.updatedReport as EventUpdateReport;
            } else {
                this.eventUpdateReports.push(reportFormUpdated.updatedReport as EventUpdateReport);
            }
        } else if (reportFormUpdated.updatedType === 'incidentCharacteristics') {
            const index = this.incidentCharacteristicsReports.findIndex(r => r.id === reportFormUpdated.updatedReport.id);
            if (index !== -1) {
                this.incidentCharacteristicsReports[index] = reportFormUpdated.updatedReport as IncidentCharacteristics;
            } else {
                this.incidentCharacteristicsReports.push(reportFormUpdated.updatedReport as IncidentCharacteristics);
            }
        } else if (reportFormUpdated.updatedType === 'emergencyResource') {
            const index = this.emergencyResourceRequests.findIndex(r => r.id === reportFormUpdated.updatedReport.id);
            if (index !== -1) {
                this.emergencyResourceRequests[index] = reportFormUpdated.updatedReport as EmergencyResourceRequest;
            } else {
                this.emergencyResourceRequests.push(reportFormUpdated.updatedReport as EmergencyResourceRequest);
            }
        } else if (reportFormUpdated.updatedType === 'damageAssessment') {
            const index = this.damageAssessmentReports.findIndex(r => r.id === reportFormUpdated.updatedReport.id);
            if (index !== -1) {
                this.damageAssessmentReports[index] = reportFormUpdated.updatedReport as DamageAssessmentReport;
            } else {
                this.damageAssessmentReports.push(reportFormUpdated.updatedReport as DamageAssessmentReport);
            }
        }
    }

    openSiteStatusReportForm(report: SiteStatusReport | null = null): void {
        this.modalService
            .create({
                nzTitle: 'Site Status Report',
                nzContent: SiteStatusReportFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: {
                    height: '85vh',
                    overflow: 'auto',
                    padding: '0',
                },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: {
                    id: report ? report.id : null,
                    eventId: this.eventId,
                    accountId: this.accountId,
                    incidentCommanderId: this.incidentCommanderId,
                    canCreateUpdateForms: this.canCreateUpdateForms,
                },
            })
            .afterClose.subscribe((reportData: SiteStatusReport | undefined | null) => {
                if (reportData) {
                    // if not found by id add or replace it
                    const index = this.siteStatusReports.findIndex(r => r.id === reportData.id);
                    if (index === -1) {
                        this.siteStatusReports.push(reportData);
                    } else {
                        this.siteStatusReports[index] = reportData;
                    }
                    this.reportUpdated.emit({ updatedType: 'siteStatus', updatedReport: reportData });
                }
            });
    }

    openEventUpdateReportForm(report: EventUpdateReport | null = null): void {
        this.modalService
            .create({
                nzTitle: 'Event Update Report',
                nzContent: EventUpdateReportFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: {
                    height: '85vh',
                    overflow: 'auto',
                    padding: '0',
                },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: {
                    id: report ? report.id : null,
                    eventId: this.eventId,
                    accountId: this.accountId,
                    canCreateUpdateForms: this.canCreateUpdateForms,
                },
            })
            .afterClose.subscribe((reportData: EventUpdateReport | undefined | null) => {
                if (reportData) {
                    const index = this.eventUpdateReports.findIndex(r => r.id === reportData.id);
                    if (index === -1) {
                        this.eventUpdateReports.push(reportData);
                    } else {
                        this.eventUpdateReports[index] = reportData;
                    }
                    this.reportUpdated.emit({ updatedType: 'eventUpdate', updatedReport: reportData });
                }
            });
    }

    openIncidentCharacteristicsForm(report: IncidentCharacteristics | null = null): void {
        this.modalService
            .create({
                nzTitle: 'Incident Characteristics',
                nzContent: IncidentCharacteristicsFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: {
                    height: '85vh',
                    overflow: 'auto',
                    padding: '0',
                },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: {
                    id: report ? report.id : null,
                    eventId: this.eventId,
                    accountId: this.accountId,
                    canCreateUpdateForms: this.canCreateUpdateForms,
                },
            })
            .afterClose.subscribe((reportData: IncidentCharacteristics | undefined | null) => {
                if (reportData) {
                    const index = this.incidentCharacteristicsReports.findIndex(r => r.id === reportData.id);
                    if (index === -1) {
                        this.incidentCharacteristicsReports.push(reportData);
                    } else {
                        this.incidentCharacteristicsReports[index] = reportData;
                    }
                    this.reportUpdated.emit({ updatedType: 'incidentCharacteristics', updatedReport: reportData });
                }
            });
    }

    openEmergencyResourceRequestForm(report: EmergencyResourceRequest | null = null): void {
        this.modalService
            .create({
                nzTitle: 'School Emergency Resource Request',
                nzContent: EmergencyResourceRequestFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: {
                    height: '85vh',
                    overflow: 'auto',
                    padding: '0',
                },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: {
                    id: report ? report.id : null,
                    eventId: this.eventId,
                    accountId: this.accountId,
                    canCreateUpdateForms: this.canCreateUpdateForms,
                },
            })
            .afterClose.subscribe((reportData: EmergencyResourceRequest | undefined | null) => {
                if (reportData) {
                    const index = this.emergencyResourceRequests.findIndex(r => r.id === reportData.id);
                    if (index === -1) {
                        this.emergencyResourceRequests.push(reportData);
                    } else {
                        this.emergencyResourceRequests[index] = reportData;
                    }
                    this.reportUpdated.emit({ updatedType: 'emergencyResource', updatedReport: reportData });
                }
            });
    }

    openDamageAssessmentReportForm(report: DamageAssessmentReport | null = null): void {
        this.modalService
            .create({
                nzTitle: 'Damage Assessment Report',
                nzContent: DamageAssessmentReportFormComponent,
                nzWidth: '75%',
                nzStyle: { top: '5%' },
                nzBodyStyle: {
                    height: '85vh',
                    overflow: 'auto',
                    padding: '0',
                },
                nzFooter: null,
                nzClosable: true,
                nzMaskClosable: false,
                nzData: {
                    id: report ? report.id : null,
                    eventId: this.eventId,
                    accountId: this.accountId,
                    canCreateUpdateForms: this.canCreateUpdateForms,
                },
            })
            .afterClose.subscribe((reportData: DamageAssessmentReport | undefined | null) => {
                if (reportData) {
                    const index = this.damageAssessmentReports.findIndex(r => r.id === reportData.id);
                    if (index === -1) {
                        this.damageAssessmentReports.push(reportData);
                    } else {
                        this.damageAssessmentReports[index] = reportData;
                    }
                    this.reportUpdated.emit({ updatedType: 'damageAssessment', updatedReport: reportData });
                }
            });
    }
}
