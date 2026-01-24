import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { IncidentCharacteristics } from '../models/incident-characteristics';
import { IncidentCharacteristicsService } from './incident-characteristics.service';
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
    selector: 'app-incident-characteristics-form',
    templateUrl: './incident-characteristics-form.component.html',
})
export class IncidentCharacteristicsFormComponent implements OnInit {
    id: number | null = null; // ID for existing report, null for new report
    eventId!: number;
    accountId!: number;
    canCreateUpdateForms = false;

    incidentForm!: FormGroup;
    saving = false;
    downloadingPdf = false;
    incidentCharacteristics!: IncidentCharacteristics;
    defaultOpenValue = new Date(new Date().setHours(0, 0, 0, 0)); // Current date with 00:00:00

    incidentTypes = [
        'Fire',
        'Earthquake',
        'Flood',
        'Tornado',
        'Severe Weather',
        'Power Outage',
        'Gas Leak',
        'Hazardous Material Spill',
        'Medical Emergency',
        'Violence/Threat',
        'Lockdown',
        'Bomb Threat',
        'Structural Damage',
        'Chemical Exposure',
        'Evacuation',
        'Shelter in Place',
        'Transportation Accident',
        'Utility Failure',
        'Cyber Security Incident',
        'Other',
    ];

    constructor(
        private fb: FormBuilder,
        private incidentCharacteristicsService: IncidentCharacteristicsService,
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
            ? this.incidentCharacteristicsService.get(this.id)
            : this.incidentCharacteristicsService.createIncidentCharacteristics(this.accountId, this.eventId)
        ).subscribe({
            next: (characteristics: IncidentCharacteristics) => {
                this.incidentCharacteristics = characteristics;
                this.initializeForm(characteristics);
            },
        });
    }

    save(closeModal = true): Subscription | null {
        CommonFunctions.markFormGroupAsDirty(this.incidentForm);
        if (!this.incidentForm.valid) {
            this.message.error(Messages.error, '', { nzKey: 'key' });
            return null;
        }

        this.saving = true;
        const formValue = this.incidentForm.value;

        const incidentData: IncidentCharacteristics = {
            ...formValue,
            incidentDate: DateTimeHelper.formatDateForServer(formValue.incidentDate),
            incidentTime: DateTimeHelper.formatTimeForServer(formValue.incidentTime),
            incidentType: Array.isArray(formValue.incidentType) ? formValue.incidentType[0] || '' : formValue.incidentType,
        };

        return this.incidentCharacteristicsService.update(this.incidentCharacteristics.id, incidentData).subscribe({
            next: (updatedIncident: IncidentCharacteristics) => {
                this.saving = false;
                this.message.success('Successfully saved incident characteristics', '', { nzKey: 'key' });
                if (closeModal) {
                    this.modalRef.close(updatedIncident);
                }
            },
            error: error => {
                CommonFunctions.setFormError(error, this.incidentForm);
                this.saving = false;
                this.message.error('Failed to save incident characteristics', '', { nzKey: 'key' });
            },
        });
    }

    downloadPdf(): void {
        this.downloadingPdf = true;

        if (this.canCreateUpdateForms === true) {
            const saveSubscription = this.save(false);
            if (saveSubscription) {
                saveSubscription.add(() => {
                    this.incidentCharacteristicsService.downloadPdf(this.incidentCharacteristics.id).subscribe({
                        next: (blob: Blob) => {
                            SaveAsHelper.pdf(blob, `incident-characteristics-${this.incidentCharacteristics.id}.pdf`);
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
            this.incidentCharacteristicsService.downloadPdf(this.incidentCharacteristics.id).subscribe({
                next: (blob: Blob) => {
                    SaveAsHelper.pdf(blob, `incident-characteristics-${this.incidentCharacteristics.id}.pdf`);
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

    onSave(): void {
        this.save();
    }

    cancel(): void {
        this.modalRef.close(this.incidentCharacteristics);
    }

    onIncidentTypeChange(values: string[]): void {
        if (values && values.length > 1) {
            // Keep only the latest selected/entered value
            const latestValue = values[values.length - 1];
            this.incidentForm.get('incidentType')?.setValue([latestValue], { emitEvent: false });
        }
    }

    private initializeForm(characteristics?: IncidentCharacteristics): void {
        const incidentDate = characteristics ? DateTimeHelper.parseDateFromServer(characteristics.incidentDate) || new Date() : new Date();
        const incidentTime = characteristics ? DateTimeHelper.parseTimeFromServer(characteristics.incidentTime) : null;

        this.incidentForm = this.fb.group({
            id: [characteristics?.id || null],
            accountId: [this.accountId],
            eventId: [this.eventId],
            incidentDate: [incidentDate],
            incidentTime: [incidentTime],
            incidentLocation: [characteristics?.incidentLocation || ''],
            incidentType: [characteristics?.incidentType ? [characteristics.incidentType] : []],
            contacts: [characteristics?.contacts || []],
            notes: [characteristics?.notes || ''],
        });

        if (this.canCreateUpdateForms) {
            this.incidentForm.enable({ emitEvent: false });
        } else {
            this.incidentForm.disable({ emitEvent: false });
        }
    }
}
