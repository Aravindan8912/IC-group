import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { DamageAssessmentReport } from '../models/damage-assessment-report';
import { DamageAssessmentReportService } from './damage-assessment-report.service';
import { NzModalRef, NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { Subscription } from 'rxjs';

interface ModalData {
    id?: number; // Optional ID for existing report
    eventId: number;
    accountId: number;
    canCreateUpdateForms?: boolean;
}

@Component({
    selector: 'app-damage-assessment-report-form',
    templateUrl: './damage-assessment-report-form.component.html',
})
export class DamageAssessmentReportFormComponent implements OnInit {
    id: number | null = null; // ID for existing report, null for new report
    eventId!: number;
    accountId!: number;
    canCreateUpdateForms = false;

    reportForm!: FormGroup;
    saving = false;
    downloadingPdf = false;
    report!: DamageAssessmentReport;

    constructor(
        private fb: FormBuilder,
        private damageAssessmentReportService: DamageAssessmentReportService,
        private message: NzNotificationService,
        private modalRef: NzModalRef,
        @Inject(NZ_MODAL_DATA) private modalData: ModalData
    ) {
        this.id = this.modalData.id || null; // Use provided ID or null for new report
        this.eventId = this.modalData.eventId;
        this.accountId = this.modalData.accountId;
        this.canCreateUpdateForms = this.modalData.canCreateUpdateForms ?? false;
        this.initializeForm();
    }

    ngOnInit(): void {
        (this.id
            ? this.damageAssessmentReportService.get(this.id)
            : this.damageAssessmentReportService.createDamageAssessmentReport(this.accountId, this.eventId)
        ).subscribe({
            next: (report: DamageAssessmentReport) => {
                this.report = report;
                this.initializeForm(report);
            },
        });
    }

    private initializeForm(report?: DamageAssessmentReport): void {
        const assessmentDate = report ? DateTimeHelper.parseDateFromServer(report.assessmentDate) || new Date() : new Date();

        this.reportForm = this.fb.group({
            id: [report?.id || null],
            accountId: [this.accountId],
            eventId: [this.eventId],
            assessmentDate: [assessmentDate],
            damageAssessments: [report?.damageAssessments || []],
            notes: [report?.notes || ''],
            safeForReoccupancy: [report?.safeForReoccupancy],
            closedDueToHazardousCondition: [report?.closedDueToHazardousCondition],
            correctiveMeasures: [report?.correctiveMeasures || ''],
        });

        if (this.canCreateUpdateForms) {
            this.reportForm.enable({ emitEvent: false });
        } else {
            this.reportForm.disable({ emitEvent: false });
        }
    }

    onSave(): void {
        this.save();
    }

    onCancel(): void {
        this.modalRef.close(this.report);
    }

    downloadPdf(): void {
        this.downloadingPdf = true;

        if (this.canCreateUpdateForms === true) {
            const saveSubscription = this.save(false);
            if (saveSubscription) {
                saveSubscription.add(() => {
                    this.damageAssessmentReportService.downloadPdf(this.report.id).subscribe({
                        next: (blob: Blob) => {
                            SaveAsHelper.pdf(blob, `damage-assessment-report-${this.report.id}.pdf`);
                            this.downloadingPdf = false;
                        },
                        error: error => {
                            this.downloadingPdf = false;
                            this.message.error('Failed to download PDF', '', { nzKey: 'key' });
                            console.error('Error downloading PDF:', error);
                        },
                    });
                });
            } else {
                this.downloadingPdf = false;
                this.message.error('Please save the form before downloading PDF', '', { nzKey: 'key' });
            }
        } else {
            // Just download PDF without saving
            this.damageAssessmentReportService.downloadPdf(this.report.id).subscribe({
                next: (blob: Blob) => {
                    SaveAsHelper.pdf(blob, `damage-assessment-report-${this.report.id}.pdf`);
                    this.downloadingPdf = false;
                },
                error: error => {
                    this.downloadingPdf = false;
                    this.message.error('Failed to download PDF', '', { nzKey: 'key' });
                    console.error('Error downloading PDF:', error);
                },
            });
        }
    }

    private save(closeModal = true): Subscription | null {
        CommonFunctions.markFormGroupAsDirty(this.reportForm);
        if (!this.reportForm.valid) {
            this.message.error(Messages.error, '', { nzKey: 'key' });
            return null;
        }
        this.saving = true;
        const formValue = this.reportForm.value;

        const reportData: DamageAssessmentReport = {
            ...formValue,
            assessmentDate: DateTimeHelper.formatDateForServer(formValue.assessmentDate),
        };

        return this.damageAssessmentReportService.update(this.report.id, reportData).subscribe({
            next: (updatedReport: DamageAssessmentReport) => {
                this.saving = false;
                this.message.success('Successfully saved damage assessment report', '', { nzKey: 'key' });
                if (closeModal) {
                    this.modalRef.close(updatedReport);
                }
            },
            error: error => {
                CommonFunctions.setFormError(error, this.reportForm);
                this.saving = false;
                this.message.error('Failed to save damage assessment report', '', { nzKey: 'key' });
                console.error('Error saving report:', error);
            },
        });
    }
}
