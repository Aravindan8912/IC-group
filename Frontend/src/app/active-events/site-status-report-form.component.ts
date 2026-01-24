import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { SiteStatusReport } from '../models/site-status-report';
import { SiteStatusReportService } from './site-status-report.service';
import { NzModalRef, NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { SiteStatusReportCommunicationMethod } from '../models/types/site-status-report.type';
import { CheckboxOption } from '../shared/components/checkbox-group.component';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { Subscription } from 'rxjs';

interface ModalData {
    id?: number; // Optional ID for existing report
    eventId: number;
    accountId: number;
    incidentCommanderId: number;
    canCreateUpdateForms?: boolean;
}

@Component({
    selector: 'app-site-status-report-form',
    templateUrl: './site-status-report-form.component.html',
})
export class SiteStatusReportFormComponent implements OnInit {
    id: number | null = null; // ID for existing report, null for new report
    eventId!: number;
    accountId!: number;
    incidentCommanderId!: number;
    canCreateUpdateForms = false;

    reportForm!: FormGroup;
    saving = false;
    downloadingPdf = false;
    report!: SiteStatusReport;
    defaultOpenValue = new Date(new Date().setHours(0, 0, 0, 0)); // Current date with 00:00:00

    // Communication method options
    communicationMethodOptions: CheckboxOption[] = [
        { value: SiteStatusReportCommunicationMethod.TwoWayRadio, label: '2-way Radio', checked: false },
        { value: SiteStatusReportCommunicationMethod.Radio, label: 'Radio', checked: false },
        { value: SiteStatusReportCommunicationMethod.Telephone, label: 'Telephone', checked: false },
        { value: SiteStatusReportCommunicationMethod.Messenger, label: 'Messenger', checked: false },
    ];

    constructor(
        private fb: FormBuilder,
        private siteStatusReportService: SiteStatusReportService,
        private message: NzNotificationService,
        private modalRef: NzModalRef,
        @Inject(NZ_MODAL_DATA) private modalData: ModalData
    ) {
        // Extract data from modal
        this.id = this.modalData.id || null; // Use provided ID or null for new report
        this.eventId = this.modalData.eventId;
        this.accountId = this.modalData.accountId;
        this.incidentCommanderId = this.modalData.incidentCommanderId;
        this.canCreateUpdateForms = this.modalData.canCreateUpdateForms ?? false;

        // Initialize form to prevent template errors
        this.initializeForm();
    }

    ngOnInit(): void {
        (this.id
            ? this.siteStatusReportService.get(this.id)
            : this.siteStatusReportService.createSiteStatusReport(this.accountId, this.eventId)
        ).subscribe({
            next: (report: SiteStatusReport) => {
                this.report = report;
                this.initializeForm(report);
            },
        });
    }

    save(closeModal = true): Subscription | void {
        CommonFunctions.markFormGroupAsDirty(this.reportForm);
        if (!this.reportForm.valid) {
            this.message.error(Messages.error, '', { nzKey: 'key' });
            return;
        }

        this.saving = true;
        const formValue = this.reportForm.value;

        // Format date and time for server using DateTimeHelper
        const reportData: SiteStatusReport = {
            ...formValue,
            reportDate: DateTimeHelper.formatDateForServer(formValue.reportDate),
            reportTime: DateTimeHelper.formatTimeForServer(formValue.reportTime),
        };

        return this.siteStatusReportService.update(this.report.id, reportData).subscribe({
            next: (savedReport: SiteStatusReport) => {
                this.saving = false;
                this.report = savedReport;
                this.message.success('Successfully saved site status report', '', { nzKey: 'key' });
                if (closeModal) {
                    this.modalRef.close(savedReport);
                }
            },
            error: error => {
                CommonFunctions.setFormError(error, this.reportForm);
                this.saving = false;
                this.message.error('Failed to save site status report', '', { nzKey: 'key' });
            },
        });
    }

    cancel(): void {
        this.modalRef.close(this.report);
    }

    downloadPdf(): void {
        this.downloadingPdf = true;

        if (this.canCreateUpdateForms === true) {
            const saveSubscription = this.save(false);
            if (saveSubscription) {
                saveSubscription.add(() => {
                    // After save is complete, download the PDF
                    this.siteStatusReportService.downloadPdf(this.report.id).subscribe({
                        next: (blob: Blob) => {
                            SaveAsHelper.pdf(blob, `site-status-report-${this.report.id}.pdf`);
                            this.downloadingPdf = false;
                        },
                        error: () => {
                            this.downloadingPdf = false;
                            this.message.error('Failed to download PDF', '', { nzKey: 'key' });
                        },
                    });
                });
            } else {
                this.downloadingPdf = false;
                this.message.error('Please save the form before downloading PDF', '', { nzKey: 'key' });
            }
        } else {
            // Just download PDF without saving
            this.siteStatusReportService.downloadPdf(this.report.id).subscribe({
                next: (blob: Blob) => {
                    SaveAsHelper.pdf(blob, `site-status-report-${this.report.id}.pdf`);
                    this.downloadingPdf = false;
                },
                error: () => {
                    this.downloadingPdf = false;
                    this.message.error('Failed to download PDF', '', { nzKey: 'key' });
                },
            });
        }
    }

    private initializeForm(report?: SiteStatusReport): void {
        // Parse date and time from server response using DateTimeHelper when report is provided
        const reportDate = report ? DateTimeHelper.parseDateFromServer(report.reportDate) || new Date() : new Date();
        const reportTime = report ? DateTimeHelper.parseTimeFromServer(report.reportTime) : null;

        this.reportForm = this.fb.group({
            id: [report?.id || null],
            accountId: [this.accountId],
            eventId: [this.eventId],
            incidentCommanderId: [null],
            toRecipient: [report?.toRecipient || ''],
            fromSender: [report?.fromSender || ''],
            location: [report?.location || ''],
            reportDate: [reportDate],
            reportTime: [reportTime],
            communicationMethods: [report?.communicationMethods || []],
            personnelStatus: [report?.personnelStatus || []],
            structuralDamage: [report?.structuralDamage || []],
            notes: [report?.notes || ''],
        });
        if (this.canCreateUpdateForms) {
            this.reportForm.enable({ emitEvent: false });
        } else {
            this.reportForm.disable({ emitEvent: false });
        }
    }
}
