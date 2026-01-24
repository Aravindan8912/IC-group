import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subscription } from 'rxjs';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { CustomValidators } from '../utilities/validators';
import { EmailsComponent } from '../shared/components/emails.component';
import { UserService } from '../account-user/user.service';
import { User } from '../models/user';

@Component({
    templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit, OnDestroy {
    @ViewChild('tplEmails') emailsComponent!: EmailsComponent;
    passwordVisible = false;
    userForm!: FormGroup;
    private subscriptions: Array<Subscription> = [];

    get emails(): FormArray {
        return this.userForm.controls['emails'] as FormArray;
    }

    get telephones(): FormArray {
        return this.userForm.controls['telephones'] as FormArray;
    }

    constructor(
        private fb: FormBuilder,
        private service: UserService,
        private message: NzNotificationService
    ) {
        this.userForm = this.fb.group({
            id: [null, [Validators.required]],
            userName: ['', [Validators.required, CustomValidators.emailValidator]],
            password: ['', [CustomValidators.passwordValidator]],
            confirmPassword: ['', [CustomValidators.compareValidator('password')]],
            name: ['', [Validators.required]],
            emails: [[], [Validators.min(1)]],
            telephones: [[], [Validators.min(1)]],
        });
    }

    ngOnInit(): void {
        this.service.getProfile().subscribe((user: User) => {
            this.userForm.patchValue(user);
        });
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.userForm);
        if (!this.userForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        this.service.updateProfile(this.userForm.value).subscribe({
            next: () => {
                this.message.success(Messages.icgroupTeamUserUpdateSuccess, '', {
                    nzKey: 'key',
                });
            },
            error: error => CommonFunctions.setFormError(error, this.userForm),
        });
    }
}
