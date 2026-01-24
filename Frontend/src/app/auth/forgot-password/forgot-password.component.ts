import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthRoutes } from 'src/app/utilities/routes';
import { CommonFunctions } from 'src/app/utilities/common-functions';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Messages } from 'src/app/utilities/message';
import { AuthService } from '../auth.service';
import { CustomValidators } from 'src/app/utilities/validators';

@Component({
    selector: 'app-forgot-password',
    templateUrl: './forgot-password.component.html',
})
export class ForgotPaswordComponent {
    forgotPasswordForm: FormGroup;
    resetButtonLoading = false;

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private authService: AuthService,
        private message: NzNotificationService
    ) {
        this.forgotPasswordForm = this.fb.group({
            email: ['', [Validators.required, CustomValidators.emailValidator]],
        });
    }

    resetPassword(): void {
        CommonFunctions.markFormGroupAsDirty(this.forgotPasswordForm);
        if (!this.forgotPasswordForm.valid) {
            return;
        }
        this.resetButtonLoading = true;
        this.authService.forgotPassword(this.forgotPasswordForm.value).subscribe({
            next: () => {
                this.resetButtonLoading = false;
                this.message.success(Messages.forgotPasswordSuccess, '', {
                    nzKey: 'key',
                });
                this.resetButtonLoading = false;
                this.router.navigate([AuthRoutes['login']]);
            },
            error: () => (this.resetButtonLoading = false),
        });
    }

    goToLogin(): void {
        this.router.navigate([AuthRoutes['login']]);
    }
}
