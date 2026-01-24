import { Component, Inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { EmergencyResourceRequest } from '../models/emergency-resource-request';
import { EmergencyResourceRequestService } from './emergency-resource-request.service';
import { NzModalRef, NZ_MODAL_DATA } from 'ng-zorro-antd/modal';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { ResourceRequestTo, ResourceType, ResourceToSupport } from '../models/types/emergency-resource-request.type';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CheckboxOption } from '../shared/components/checkbox-group.component';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { Subscription } from 'rxjs';

interface ModalData {
    id?: number; // Optional ID for existing request
    eventId: number;
    accountId: number;
    canCreateUpdateForms?: boolean;
}

@Component({
    selector: 'app-emergency-resource-request-form',
    templateUrl: './emergency-resource-request-form.component.html',
})
export class EmergencyResourceRequestFormComponent implements OnInit {
    id: number | null = null; // ID for existing request, null for new request
    eventId!: number;
    accountId!: number;
    canCreateUpdateForms = false;

    requestForm!: FormGroup;
    saving = false;
    downloadingPdf = false;
    request!: EmergencyResourceRequest;
    defaultOpenValue = new Date(new Date().setHours(0, 0, 0, 0)); // Current date with 00:00:00

    // Checkbox options for request made to
    requestMadeToOptions: CheckboxOption[] = [
        { value: ResourceRequestTo.Police, label: 'Police', checked: false },
        { value: ResourceRequestTo.EMS, label: 'EMS', checked: false },
        { value: ResourceRequestTo.Fire, label: 'Fire', checked: false },
        { value: ResourceRequestTo.BoardOfEd, label: 'Board of Ed', checked: false },
        { value: ResourceRequestTo.CharterBoard, label: 'Charter Board', checked: false },
        { value: ResourceRequestTo.HealthDepartment, label: 'Health Department', checked: false },
        { value: ResourceRequestTo.ARC, label: 'ARC', checked: false },
        { value: ResourceRequestTo.City, label: 'City', checked: false },
        { value: ResourceRequestTo.County, label: 'County', checked: false },
        { value: ResourceRequestTo.State, label: 'State', checked: false },
        { value: ResourceRequestTo.Other, label: 'Other', checked: false },
    ];

    // Checkbox options for resource types
    resourceTypeOptions: CheckboxOption[] = [
        { value: ResourceType.LifeSafety, label: 'Life Safety', checked: false },
        { value: ResourceType.ThreatToProperty, label: 'Threat to Property', checked: false },
        { value: ResourceType.HealthAndWelfare, label: 'Health and Welfare', checked: false },
    ];

    // Checkbox options for resources to support
    resourcesToSupportOptions: CheckboxOption[] = [
        { value: ResourceToSupport.Command, label: 'Command', checked: false },
        { value: ResourceToSupport.Planning, label: 'Planning', checked: false },
        { value: ResourceToSupport.Logistics, label: 'Logistics', checked: false },
        { value: ResourceToSupport.AdministrativeAndFinance, label: 'Administrative and Finance', checked: false },
        { value: ResourceToSupport.Operations, label: 'Operations', checked: false },
        { value: ResourceToSupport.SearchAndRescue, label: 'Search and Rescue', checked: false },
        { value: ResourceToSupport.StudentRelease, label: 'Student Release', checked: false },
        { value: ResourceToSupport.MentalHealth, label: 'Mental Health', checked: false },
        { value: ResourceToSupport.MedicalAid, label: 'Medical Aid', checked: false },
        { value: ResourceToSupport.Communications, label: 'Communications', checked: false },
        { value: ResourceToSupport.Security, label: 'Security', checked: false },
    ];

    get isRequestMadeToOther(): boolean {
        return this.requestForm.get('requestMadeTo')?.value.includes(ResourceRequestTo.Other);
    }

    constructor(
        private fb: FormBuilder,
        private emergencyResourceRequestService: EmergencyResourceRequestService,
        private message: NzNotificationService,
        private modalRef: NzModalRef,
        @Inject(NZ_MODAL_DATA) private modalData: ModalData
    ) {
        // Extract data from modal
        this.id = this.modalData.id || null; // Use provided ID or null for new request
        this.eventId = this.modalData.eventId;
        this.accountId = this.modalData.accountId;
        this.canCreateUpdateForms = this.modalData.canCreateUpdateForms ?? false;

        // Initialize form to prevent template errors
        this.initializeForm();
    }

    ngOnInit(): void {
        (this.id
            ? this.emergencyResourceRequestService.get(this.id)
            : this.emergencyResourceRequestService.createEmergencyResourceRequest(this.accountId, this.eventId)
        ).subscribe({
            next: (request: EmergencyResourceRequest) => {
                this.request = request;
                this.initializeForm(request);
            },
        });
    }

    private initializeForm(request?: EmergencyResourceRequest): void {
        // Parse date and time from server response using DateTimeHelper when request is provided
        const requestDate = request ? DateTimeHelper.parseDateFromServer(request.requestDate) || new Date() : new Date();
        const requestTime = request ? DateTimeHelper.parseTimeFromServer(request.requestTime) : null;

        this.requestForm = this.fb.group({
            id: [request?.id || null],
            accountId: [this.accountId],
            eventId: [this.eventId],
            requesterName: [request?.requesterName || ''],
            requestDate: [requestDate],
            requestTime: [requestTime],
            resourceRequestNumber: [request?.resourceRequestNumber || ''],
            requestMadeTo: [request?.requestMadeTo || []],
            requestMadeToOther: [request?.requestMadeToOther || ''],
            incidentLocation: [request?.incidentLocation || ''],
            resourceTypes: [request?.resourceTypes || []],
            resourcesToSupport: [request?.resourcesToSupport || []],
            resourceDescription: [request?.resourceDescription || ''],
            quantityAndDuration: [request?.quantityAndDuration || ''],
            whenNeeded: [request?.whenNeeded || ''],
            deliveryLocation: [request?.deliveryLocation || ''],
            contactPersonName: [request?.contactPerson?.name || ''],
            contactPersonPhone: [request?.contactPerson?.phone || ''],
        });

        if (this.canCreateUpdateForms) {
            this.requestForm.enable({ emitEvent: false });
        } else {
            this.requestForm.disable({ emitEvent: false });
        }
    }

    requestMadeToChange(): void {
        if (this.isRequestMadeToOther === false) {
            this.requestForm.controls['requestMadeToOther'].patchValue('');
        }
    }

    onSave(): void {
        this.save();
    }

    onCancel(): void {
        this.modalRef.close(this.request);
    }

    downloadPdf(): void {
        this.downloadingPdf = true;

        if (this.canCreateUpdateForms === true) {
            const saveSubscription = this.save(false);
            if (saveSubscription) {
                saveSubscription.add(() => {
                    this.emergencyResourceRequestService.downloadPdf(this.request.id).subscribe({
                        next: (blob: Blob) => {
                            SaveAsHelper.pdf(blob, `emergency-resource-request-${this.request.id}.pdf`);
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
            this.emergencyResourceRequestService.downloadPdf(this.request.id).subscribe({
                next: (blob: Blob) => {
                    SaveAsHelper.pdf(blob, `emergency-resource-request-${this.request.id}.pdf`);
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
        CommonFunctions.markFormGroupAsDirty(this.requestForm);
        if (!this.requestForm.valid) {
            this.message.error(Messages.error, '', { nzKey: 'key' });
            return null;
        }
        this.saving = true;
        const formValue = this.requestForm.value;

        // Format date and time for server using DateTimeHelper and build contact person object
        const requestData: EmergencyResourceRequest = {
            ...formValue,
            requestDate: DateTimeHelper.formatDateForServer(formValue.requestDate),
            requestTime: DateTimeHelper.formatTimeForServer(formValue.requestTime),
            contactPerson: {
                name: formValue.contactPersonName || '',
                phone: formValue.contactPersonPhone || '',
            },
        };

        // Remove the separate contact person fields from the request data
        delete (requestData as any).contactPersonName;
        delete (requestData as any).contactPersonPhone;

        return this.emergencyResourceRequestService.update(this.request.id, requestData).subscribe({
            next: (updatedRequest: EmergencyResourceRequest) => {
                this.saving = false;
                this.message.success('Successfully saved school emergency resource request', '', { nzKey: 'key' });
                if (closeModal) {
                    this.modalRef.close(updatedRequest);
                }
            },
            error: error => {
                CommonFunctions.setFormError(error, this.requestForm);
                this.saving = false;
                this.message.error('Failed to save school emergency resource request', '', { nzKey: 'key' });
                console.error('Error saving request:', error);
            },
        });
    }
}
