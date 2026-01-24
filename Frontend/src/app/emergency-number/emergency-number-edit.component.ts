import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { EmergencyNumberService } from './emergency-number.service';
import { NumberHelper } from '../utilities/number.helper';
import { EmergencyNumber } from '../models/emergency-number';
import { mergeMap } from 'rxjs';

@Component({
    templateUrl: './emergency-number-edit.component.html',
})
export class EmergencyNumberEditComponent implements OnInit {
    emergencyNumberForm!: FormGroup;
    private id = 0;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: EmergencyNumberService,
        private message: NzNotificationService
    ) {
        this.emergencyNumberForm = this.fb.group({
            id: [null, Validators.required],
            accountId: [null, Validators.required],
            serviceName: ['', [Validators.required]],
            category: [''],
            telephones: [[], []],
        });
    }

    ngOnInit(): void {
        this.activatedRoute.paramMap
            .pipe(
                mergeMap((paramMap: ParamMap) => {
                    this.id = NumberHelper.toNumber(paramMap.get('id'));
                    return this.service.get(this.id);
                })
            )
            .subscribe((emergencyNumber: EmergencyNumber) => {
                this.emergencyNumberForm.patchValue(emergencyNumber);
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
        this.service.update(this.id, this.emergencyNumberForm.value).subscribe({
            next: () => {
                this.message.success(Messages.emergencyNumberUpdateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.emergencyNumberForm),
        });
    }

    cancel(): void {
        this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
    }
}
