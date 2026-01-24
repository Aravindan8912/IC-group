import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { EmergencyNumberService } from './emergency-number.service';
import { NumberHelper } from '../utilities/number.helper';

@Component({
    templateUrl: './emergency-number-add.component.html',
})
export class EmergencyNumberAddComponent {
    emergencyNumberForm!: FormGroup;
    private accountId: number;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: EmergencyNumberService,
        private message: NzNotificationService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.emergencyNumberForm = this.fb.group({
            accountId: [this.accountId, Validators.required],
            serviceName: ['', [Validators.required]],
            category: [''],
            telephones: [[], []],
        });
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.emergencyNumberForm);
        if (!this.emergencyNumberForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        this.service.create(this.emergencyNumberForm.value).subscribe({
            next: () => {
                this.message.success(Messages.emergencyNumberCreateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.emergencyNumberForm),
        });
    }

    cancel(): void {
        this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
    }
}
