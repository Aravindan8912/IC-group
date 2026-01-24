import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { PlansService } from './plans.service';
import { Plan } from '../models/plan';
import { NumberHelper } from '../utilities/number.helper';
import { mergeMap } from 'rxjs';

@Component({
    templateUrl: './plans-edit.component.html',
})
export class PlansEditComponent implements OnInit {
    planForm!: FormGroup;
    private id = 0;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: PlansService,
        private message: NzNotificationService
    ) {
        this.planForm = this.fb.group({
            id: [null, Validators.required],
            name: ['', [Validators.required]],
            price: [0, [Validators.required, Validators.min(0)]],
            description: [''],
            status: ['active', [Validators.required]],
        });
    }

    ngOnInit(): void {
        this.activatedRoute.paramMap
            .pipe(
                mergeMap((paramMap: ParamMap) => {
                    this.id = NumberHelper.toNumber(paramMap.get('id'));
                    console.log('Loading plan with ID:', this.id);
                    if (!this.id || this.id <= 0) {
                        throw new Error(`Invalid plan ID: ${paramMap.get('id')}`);
                    }
                    return this.service.get(this.id);
                })
            )
            .subscribe({
                next: (plan: Plan) => {
                    console.log('Plan loaded successfully:', plan);
                    if (plan) {
                        this.planForm.patchValue(plan);
                    } else {
                        this.message.error('Plan not found', '', { nzKey: 'key' });
                        this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
                    }
                },
                error: (error) => {
                    console.error('Error loading plan:', error);
                    const errorMessage = error?.error?.message || error?.message || 'Failed to load plan';
                    this.message.error('Error', errorMessage, { nzKey: 'key' });
                    this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
                }
            });
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.planForm);
        if (!this.planForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        
        // Use updatePlan with planId and form data
        const planData = this.planForm.value;
        // Ensure ID matches
        planData.id = this.id;
        
        this.service.updatePlan(this.id, planData).subscribe({
            next: () => {
                this.message.success('Plan updated successfully', '', {
                    nzKey: 'key',
                });
                this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
            },
            error: error => {
                console.error('Update plan error:', error);
                CommonFunctions.setFormError(error, this.planForm);
            },
        });
    }

    cancel(): void {
        this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
    }
}

