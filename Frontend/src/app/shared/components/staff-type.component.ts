import { Component } from '@angular/core';
import { StaffTypeService } from '../services/staff-type.service';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonFunctions } from 'src/app/utilities/common-functions';
import { Messages } from 'src/app/utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { StaffType } from 'src/app/models/staff-type';

@Component({
    selector: 'app-staff-type',
    templateUrl: './staff-type.component.html',
})
export class StaffTypeComponent {
    form: FormGroup;
    constructor(
        private fb: FormBuilder,
        private service: StaffTypeService,
        private modalRef: NzModalRef,
        private message: NzNotificationService
    ) {
        this.form = this.fb.group({
            name: ['', [Validators.required]],
            description: [''],
        });
    }

    save() {
        CommonFunctions.markFormGroupAsDirty(this.form);
        if (!this.form.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        this.service.create(this.form.value).subscribe({
            next: (roleType: StaffType) => {
                this.message.success(Messages.staffTypeSuccess, '', {
                    nzKey: 'key',
                });

                this.modalRef.close(roleType);
            },
            error: error => CommonFunctions.setFormError(error, this.form),
        });
    }

    cancel(): void {
        this.modalRef.close(null);
    }
}
