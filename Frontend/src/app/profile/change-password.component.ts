import { Component } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AuthService } from '../auth/auth.service';
import { ChangePassword } from '../models/auth-user';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { CustomValidators } from '../utilities/validators';

@Component({
    templateUrl: './change-password.component.html',
})
export class ChangePasswordComponent {
    changePasswordForm!: FormGroup;
    passwordVisible = false;

    constructor(
        private fb: FormBuilder,
        private authService: AuthService,
        private message: NzNotificationService
    ) {
        this.changePasswordForm = this.fb.group({
            currentPassword: ['', [Validators.required]],
            newPassword: ['', [Validators.required, CustomValidators.passwordValidator]],
            confirmPassword: ['', [Validators.required, CustomValidators.compareValidator('newPassword')]],
        });
    }

    changePassword(): void {
        CommonFunctions.markFormGroupAsDirty(this.changePasswordForm);
        if (!this.changePasswordForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        const changePassword = new ChangePassword();
        changePassword.currentPassword = this.changePasswordForm.value.currentPassword;
        changePassword.newPassword = this.changePasswordForm.value.newPassword;
        this.authService.changePassword(changePassword).subscribe({
            next: () => {
                this.message.success(Messages.passwordUpdateSuccess, '', { nzKey: 'key' });
            },
            error: error => CommonFunctions.setFormError(error, this.changePasswordForm),
        });
    }
}
