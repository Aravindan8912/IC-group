import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { PlansService } from './plans.service';
import { NumberHelper } from '../utilities/number.helper';
import { Assert } from '../utilities/assert';

@Component({
    templateUrl: './plans-add.component.html',
})
export class PlansAddComponent implements OnInit {
    planForm!: FormGroup;
    accountId: number | null = null;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: PlansService,
        private message: NzNotificationService
    ) {
        this.planForm = this.fb.group({
            name: ['', [Validators.required]],
            price: [0, [Validators.required, Validators.min(0)]],
            description: [''],
            status: ['active', [Validators.required]],
        });
    }

    ngOnInit(): void {
        // Extract accountId (clientId) from route params, similar to plans-list component
        const paramMapValue = this.activatedRoute.snapshot.paramMap.get('clientId') ||
                             this.activatedRoute.snapshot.parent?.paramMap.get('clientId') ||
                             this.activatedRoute.snapshot.parent?.parent?.paramMap.get('clientId');
        
        const routeParams = this.activatedRoute.snapshot.params;
        const parentParams = this.activatedRoute.snapshot.parent?.params;
        const parentParentParams = this.activatedRoute.snapshot.parent?.parent?.params;
        
        const clientId = NumberHelper.toNumber(
            paramMapValue || 
            routeParams['clientId'] || 
            parentParams?.['clientId'] || 
            parentParentParams?.['clientId'] || 
            0
        );
        
        // Also check query params as fallback
        const queryAccountId = this.activatedRoute.snapshot.queryParams['accountId'];
        if (queryAccountId) {
            this.accountId = NumberHelper.toNumber(queryAccountId);
        } else if (clientId > 0) {
            this.accountId = clientId;
        }
        
        console.log('PlansAddComponent - Extracted accountId:', this.accountId);
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.planForm);
        if (!this.planForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        
        // Format the form value to ensure proper data types
        const formValue = this.planForm.value;
        const planData: any = {
            name: formValue.name?.trim() || '',
            description: formValue.description?.trim() || '',
            status: formValue.status || 'active',
        };
        
        // Ensure price is a number, not a string
        const priceValue = formValue.price;
        if (priceValue !== null && priceValue !== undefined && priceValue !== '') {
            const priceNum = typeof priceValue === 'number' ? priceValue : Number(priceValue);
            if (Number.isFinite(priceNum) && priceNum >= 0) {
                planData.price = priceNum;
            } else {
                this.message.error('Price must be a valid number greater than or equal to 0', '', {
                    nzKey: 'key',
                });
                return;
            }
        } else {
            planData.price = 0;
        }
        
        console.log('Sending plan data:', planData);
        console.log('AccountId for plan creation:', this.accountId);
        
        // Create Plan object for the service
        const plan: any = {
            name: planData.name,
            price: planData.price,
            description: planData.description,
            status: planData.status,
        };
        
        // Use createPlan with accountId if available, otherwise use base create method
        // Check if accountId is valid and not null
        let createObservable;
        if (this.accountId !== null && Assert.isPositiveNumber(this.accountId)) {
            // TypeScript now knows accountId is number (not null)
            createObservable = this.service.createPlan(plan, this.accountId);
        } else {
            createObservable = this.service.create(planData);
        }
        
        createObservable.subscribe({
            next: (createdPlan) => {
                console.log('Plan created successfully:', createdPlan);
                this.message.success('Plan created successfully', '', {
                    nzKey: 'key',
                });
                this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
            },
            error: error => {
                console.error('Error creating plan:', error);
                console.error('Error details:', {
                    status: error?.status,
                    statusText: error?.statusText,
                    message: error?.message,
                    error: error?.error,
                    errorBody: error?.error
                });
                
                // Try to extract and display error message
                let errorMessage = 'Failed to create plan';
                if (error?.error?.message) {
                    errorMessage = Array.isArray(error.error.message) 
                        ? error.error.message.join(', ') 
                        : error.error.message;
                } else if (error?.message) {
                    errorMessage = Array.isArray(error.message) 
                        ? error.message.join(', ') 
                        : error.message;
                } else if (error?.error) {
                    errorMessage = typeof error.error === 'string' 
                        ? error.error 
                        : JSON.stringify(error.error);
                }
                
                this.message.error('Failed to create plan', errorMessage, {
                    nzKey: 'key',
                });
                
                // Set form errors if available
                if (error?.error?.message || error?.message) {
                    CommonFunctions.setFormError(error, this.planForm);
                }
            },
        });
    }

    cancel(): void {
        this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
    }
}

