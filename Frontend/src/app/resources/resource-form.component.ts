import { Component, OnInit, inject } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { Resource } from '../models/resource';
import { ResourceService } from '../shared/services/resource.service';
import { StateService } from '../shared/services/state.service';
import { State } from '../models/state';
import { ResourceModalData } from '../models/types/calendar.type';

@Component({
    templateUrl: './resource-form.component.html',
})
export class ResourceFormComponent implements OnInit {
    resourceForm!: FormGroup;
    states: State[] = [];
    readonly nzModalData: ResourceModalData = inject(NZ_MODAL_DATA);

    constructor(
        private fb: FormBuilder,
        private service: ResourceService,
        private stateService: StateService,
        private message: NzNotificationService,
        private modalRef: NzModalRef
    ) {
        this.resourceForm = this.fb.group({
            id: [null],
            stateAbbr: [null, Validators.required],
            title: ['', [Validators.required]],
            description: [''],
            link: [null, [Validators.pattern('https?://.+')]],
        });
    }

    ngOnInit(): void {
        this.stateService.getAll().subscribe((states: State[]) => {
            this.states = states;
            if (this.nzModalData.resource) {
                this.resourceForm.patchValue(this.nzModalData.resource);
            }
        });
    }

    save(): void {
        CommonFunctions.markFormGroupAsDirty(this.resourceForm);
        if (!this.resourceForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        this.service.save(this.resourceForm.value).subscribe({
            next: (resource: Resource) => {
                this.message.success(Messages.resourceSaveSuccess, '', {
                    nzKey: 'key',
                });

                this.modalRef.close(resource);
            },
            error: error => CommonFunctions.setFormError(error, this.resourceForm),
        });
    }

    cancel(): void {
        this.modalRef.close(null);
    }
}
