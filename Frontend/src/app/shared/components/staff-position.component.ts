import { Component } from '@angular/core';
import { StaffPositionService } from '../../roster/staff-position.service';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CommonFunctions } from 'src/app/utilities/common-functions';
import { Messages } from 'src/app/utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { StaffPosition } from 'src/app/models/staff-position';

@Component({
    selector: 'app-staff-position',
    templateUrl: './staff-position.component.html',
})
export class StaffPositionComponent {
    form: FormGroup;
    constructor(
        private fb: FormBuilder,
        private service: StaffPositionService,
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
            next: (roleType: StaffPosition) => {
                this.message.success(Messages.staffPositionSuccess, '', {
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
