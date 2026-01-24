import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { LocationService } from './location.service';
import { NumberHelper } from '../utilities/number.helper';

@Component({
    templateUrl: './location-add.component.html',
})
export class LocationAddComponent {
    locationForm!: FormGroup;
    private accountId: number;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: LocationService,
        private message: NzNotificationService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.locationForm = this.fb.group({
            accountId: [this.accountId, Validators.required],
            name: ['', [Validators.required]],
        });
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.locationForm);
        if (!this.locationForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        this.service.create(this.locationForm.value).subscribe({
            next: () => {
                this.message.success(Messages.LocationCreateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.locationForm),
        });
    }

    cancel(): void {
        this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
    }
}
