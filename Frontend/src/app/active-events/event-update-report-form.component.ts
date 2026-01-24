import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { EventUpdateReport } from '../models/event-update-report';
import { EventUpdateReportService } from './event-update-report.service';
import { NzModalRef, NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { EventUpdateReportDamageType, EventUpdateReportAssistanceType } from '../models/types/event-update-report.type';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CheckboxOption } from '../shared/components/checkbox-group.component';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { Subscription } from 'rxjs';

interface ModalData {
    id?: number; // Optional ID for existing report
    eventId: number;
    accountId: number;
    canCreateUpdateForms?: boolean;
}

@Component({
    selector: 'app-event-update-report-form',
    templateUrl: './event-update-report-form.component.html',
})
export class EventUpdateReportFormComponent implements OnInit {
    id: number | null = null; // ID for existing report, null for new report
    eventId!: number;
    accountId!: number;
    canCreateUpdateForms = false;

    reportForm!: FormGroup;
    saving = false;
    downloadingPdf = false;
    report!: EventUpdateReport;
    defaultOpenValue = new Date(new Date().setHours(0, 0, 0, 0)); // Current date with 00:00:00

    // Checkbox options for damage types
    damageTypeOptions: CheckboxOption[] = [
        { value: EventUpdateReportDamageType.Buildings, label: 'Buildings', checked: false },
        { value: EventUpdateReportDamageType.Infrastructure, label: 'Infrastructure', checked: false },
        { value: EventUpdateReportDamageType.UtilityProblems, label: 'Utility problems', checked: false },
        { value: EventUpdateReportDamageType.CommunicationProblems, label: 'Communication problems', checked: false },
        { value: EventUpdateReportDamageType.Other, label: 'Other', checked: false },
    ];

    // Checkbox options for assistance types
    assistanceTypeOptions: CheckboxOption[] = [
        { value: EventUpdateReportAssistanceType.Water, label: 'Water', checked: false },
        { value: EventUpdateReportAssistanceType.Food, label: 'Food', checked: false },
        { value: EventUpdateReportAssistanceType.Blankets, label: 'Blankets', checked: false },
        { value: EventUpdateReportAssistanceType.Helpers, label: 'Helpers', checked: false },
    ];

    constructor(
        private fb: FormBuilder,
        private eventUpdateReportService: EventUpdateReportService,
        private message: NzNotificationService,
        private modalRef: NzModalRef,
        @Inject(NZ_MODAL_DATA) private modalData: ModalData
    ) {
        // Extract data from modal
        this.id = this.modalData.id || null; // Use provided ID or null for new report
        this.eventId = this.modalData.eventId;
        this.accountId = this.modalData.accountId;
        this.canCreateUpdateForms = this.modalData.canCreateUpdateForms ?? false;

        // Initialize form to prevent template errors
        this.initializeForm();
    }

    ngOnInit(): void {
        (this.id
            ? this.eventUpdateReportService.get(this.id)
            : this.eventUpdateReportService.createEventUpdateReport(this.accountId, this.eventId)
        ).subscribe({
            next: (report: EventUpdateReport) => {
                this.report = report;
                this.initializeForm(report);
            },
        });
    }

    private initializeForm(report?: EventUpdateReport): void {
        // Parse date and time from server response using DateTimeHelper when report is provided
        const reportDate = report ? DateTimeHelper.parseDateFromServer(report.reportDate) || new Date() : new Date();
        const reportTime = report ? DateTimeHelper.parseTimeFromServer(report.reportTime) : null;

        this.reportForm = this.fb.group({
            id: [report?.id || null],
            accountId: [this.accountId],
            eventId: [this.eventId],
            reporterName: [report?.reporterName || ''],
            reportDate: [reportDate],
            reportTime: [reportTime],
            childrenRemaining: [report?.childrenRemaining],
            staffRemaining: [report?.staffRemaining],
            peopleMissing: [report?.peopleMissing],
            isEvacuated: [report?.isEvacuated],
            evacuationLocation: [report?.evacuationLocation || ''],
            studentReleaseInProgress: [report?.studentReleaseInProgress],
            studentReleaseGateLocation: [report?.studentReleaseGateLocation || ''],
            damageTypes: [report?.damageTypes || []],
            assistanceTypes: [report?.assistanceTypes || []],
            assistanceNumberRequired: [report?.assistanceNumberRequired],
            noAssistanceRequired: [report?.noAssistanceRequired || false],
            notes: [report?.notes || ''],
        });

        // Watch for changes in noAssistanceRequired and reset assistance fields when true
        this.reportForm.get('noAssistanceRequired')?.valueChanges.subscribe(value => {
            if (value === true) {
                // Reset assistance types and number when no assistance is required
                this.reportForm.patchValue({
                    assistanceTypes: [],
                    assistanceNumberRequired: null,
                });

                // Also reset the checkbox options state
                this.assistanceTypeOptions.forEach(option => (option.checked = false));
            }
        });

        if (this.canCreateUpdateForms) {
            this.reportForm.enable({ emitEvent: false });
        } else {
            this.reportForm.disable({ emitEvent: false });
        }
    }

    save(closeModal = true): Subscription | void {
        CommonFunctions.markFormGroupAsDirty(this.reportForm);
        if (!this.reportForm.valid) {
            this.message.error(Messages.error, '', { nzKey: 'key' });
            return;
        }
        this.saving = true;
        const formValue = this.reportForm.value;

        // Format date and time for server using DateTimeHelper and convert numeric fields
        const reportData: EventUpdateReport = {
            ...formValue,
            reportDate: DateTimeHelper.formatDateForServer(formValue.reportDate),
            reportTime: DateTimeHelper.formatTimeForServer(formValue.reportTime),
            childrenRemaining: formValue.childrenRemaining ? parseInt(formValue.childrenRemaining, 10) : null,
            staffRemaining: formValue.staffRemaining ? parseInt(formValue.staffRemaining, 10) : null,
            peopleMissing: formValue.peopleMissing ? parseInt(formValue.peopleMissing, 10) : null,
            assistanceNumberRequired: formValue.assistanceNumberRequired ? parseInt(formValue.assistanceNumberRequired, 10) : null,
        };

        return this.eventUpdateReportService.update(this.report.id, reportData).subscribe({
            next: (updatedReport: EventUpdateReport) => {
                this.saving = false;
                this.report = updatedReport;
                this.message.success('Successfully saved event update report', '', { nzKey: 'key' });
                if (closeModal) {
                    this.modalRef.close(updatedReport);
                }
            },
            error: error => {
                CommonFunctions.setFormError(error, this.reportForm);
                this.saving = false;
                this.message.error('Failed to save event update report', '', { nzKey: 'key' });
                console.error('Error saving report:', error);
            },
        });
    }

    onSave(): void {
        this.save();
    }

    downloadPdf(): void {
        this.downloadingPdf = true;

        if (this.canCreateUpdateForms === true) {
            const saveSubscription = this.save(false);
            if (saveSubscription) {
                saveSubscription.add(() => {
                    // After save is complete, download the PDF
                    this.eventUpdateReportService.downloadPdf(this.report.id).subscribe({
                        next: (blob: Blob) => {
                            SaveAsHelper.pdf(blob, `event-update-report-${this.report.id}.pdf`);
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
            this.eventUpdateReportService.downloadPdf(this.report.id).subscribe({
                next: (blob: Blob) => {
                    SaveAsHelper.pdf(blob, `event-update-report-${this.report.id}.pdf`);
                    this.downloadingPdf = false;
                },
                error: () => {
                    this.downloadingPdf = false;
                    this.message.error('Failed to download PDF', '', { nzKey: 'key' });
                },
            });
        }
    }

    onCancel(): void {
        this.modalRef.close(this.report);
    }
}
