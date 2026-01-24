import { Component, OnInit, inject } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { CohortName } from '../models/drill-record';
import { CohortNameService } from '../shared/services/cohort-name.service';

export interface CohortModalData {
    cohort: CohortName | null;
}

@Component({
    templateUrl: './cohort-form.component.html',
})
export class CohortFormComponent implements OnInit {
    cohortForm!: FormGroup;
    readonly nzModalData: CohortModalData = inject(NZ_MODAL_DATA);

    constructor(
        private fb: FormBuilder,
        private service: CohortNameService,
        private message: NzNotificationService,
        private modalRef: NzModalRef
    ) {
        this.cohortForm = this.fb.group({
            id: [null],
            name: [null, Validators.required],
            description: [''],
        });
    }

    ngOnInit(): void {
        this.cohortForm.patchValue(this.nzModalData.cohort || {});
    }

    save(): void {
        CommonFunctions.markFormGroupAsDirty(this.cohortForm);
        if (!this.cohortForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        (this.nzModalData.cohort
            ? this.service.update(this.nzModalData.cohort.id, this.cohortForm.value)
            : this.service.create(this.cohortForm.value)
        ).subscribe({
            next: (cohort: CohortName) => {
                this.message.success(Messages.cohortSaveSuccess, '', {
                    nzKey: 'key',
                });

                this.modalRef.close(cohort);
            },
            error: error => CommonFunctions.setFormError(error, this.cohortForm),
        });
    }

    cancel(): void {
        this.modalRef.close(null);
    }
}
