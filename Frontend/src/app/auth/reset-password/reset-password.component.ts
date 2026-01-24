import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { AuthRoutes } from 'src/app/utilities/routes';
import { CommonFunctions } from 'src/app/utilities/common-functions';
import { CustomValidators } from 'src/app/utilities/validators';
import { AuthService } from '../auth.service';
import { Messages } from 'src/app/utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';

@Component({
    selector: 'app-reset-password',
    templateUrl: './reset-password.component.html',
})
export class ResetPaswordComponent implements OnInit {
    resetPasswordForm: FormGroup;
    resetButtonLoading = false;

    constructor(
        private fb: FormBuilder,
        private authService: AuthService,
        private router: Router,
        private route: ActivatedRoute,
        private message: NzNotificationService
    ) {
        this.resetPasswordForm = this.fb.group({
            resetToken: [''],
            newPassword: ['', [Validators.required, CustomValidators.passwordValidator]],
            confirmPassword: ['', [Validators.required, CustomValidators.compareValidator('newPassword')]],
        });
    }

    ngOnInit(): void {
        this.route.paramMap.subscribe((params: ParamMap) => {
            this.resetPasswordForm.controls['resetToken'].patchValue(params.get('id'));
        });
    }

    resetPassword(): void {
        CommonFunctions.markFormGroupAsDirty(this.resetPasswordForm);
        if (!this.resetPasswordForm.valid) {
            return;
        }
        this.resetButtonLoading = true;
        this.authService.resetPassword(this.resetPasswordForm.value).subscribe({
            next: () => {
                this.resetButtonLoading = false;
                this.message.success(Messages.resetPasswordSuccess, '', {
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
