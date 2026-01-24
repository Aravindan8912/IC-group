import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { LocationService } from './location.service';
import { NumberHelper } from '../utilities/number.helper';
import { Location } from '../models/location';
import { mergeMap } from 'rxjs';

@Component({
    templateUrl: './location-edit.component.html',
})
export class LocationEditComponent implements OnInit {
    locationForm!: FormGroup;
    private id = 0;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: LocationService,
        private message: NzNotificationService
    ) {
        this.locationForm = this.fb.group({
            id: [null, Validators.required],
            accountId: [null, Validators.required],
            name: ['', [Validators.required]],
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
            .subscribe((emergencyNumber: Location) => {
                this.locationForm.patchValue(emergencyNumber);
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
        this.service.update(this.id, this.locationForm.value).subscribe({
            next: () => {
                this.message.success(Messages.LocationUpdateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.locationForm),
        });
    }

    cancel(): void {
        this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
    }
}
