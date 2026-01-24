import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AuthService } from './../auth.service';
import { AuthRoutes } from '../../utilities/routes';
import { Messages } from '../../utilities/message';
import { AuthUser } from 'src/app/models/auth-user';
import { CommonFunctions } from 'src/app/utilities/common-functions';
import { CustomValidators } from 'src/app/utilities/validators';
import { Assert } from 'src/app/utilities/assert';
import { mergeMap, of } from 'rxjs';
import { AccountUser } from 'src/app/models/account-user';
import { Account } from 'src/app/models/account';
import { TreeNode } from 'src/app/models/types/tree.type';
import { AccountTypeId } from 'src/app/models/helpers/account-type.helper';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
})
export class LoginComponent implements OnInit {
    loginForm!: FormGroup;
    loginButtonLoading = false;
    passwordVisible = false;
    errorMessage: string | null = null;
    redirectUrl = '';
    accountTree: TreeNode<Account>[] = [];
    parentTreeNode: TreeNode<Account> | null = null;
    childTreeNode: TreeNode<Account> | null = null;
    accountTreeFormed = false;
    private accountUsers: AccountUser[] = [];
    private authUser: AuthUser | null = null;

    constructor(
        private fb: FormBuilder,
        private authService: AuthService,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private message: NzNotificationService
    ) {}

    ngOnInit(): void {
        this.activatedRoute.queryParamMap.subscribe((params: ParamMap) => {
            this.redirectUrl = params.get('redirectUrl') || '';
            if (this.authService.isLoggedIn() === true && Assert.isNotEmptyString(this.redirectUrl)) {
                this.authService.navigateToRedirectUrl(this.redirectUrl);
            }
        });
        this.loginForm = this.fb.group({
            userName: ['', [Validators.required, CustomValidators.emailValidator]],
            password: ['', [Validators.required, CustomValidators.passwordValidator]],
            remember: [true],
        });
    }

    submitForm(): void {
        this.loginButtonLoading = true;
        CommonFunctions.markFormGroupAsDirty(this.loginForm);
        if (!this.loginForm.valid) {
            this.loginButtonLoading = false;
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        this.errorMessage = null;
        this.authService
            .login(this.loginForm.value)
            .pipe(
                mergeMap((authUser: AuthUser) => {
                    this.authUser = authUser;
                    return this.authService.listAccounts();
                })
            )
            .subscribe({
                next: (accountUsers: AccountUser[]) => {
                    this.loginButtonLoading = false;
                    if (
                        this.authUser &&
                        (this.authService.getAccountTypeId() === AccountTypeId.ICGroup ||
                            this.authService.getAccountTypeId() === AccountTypeId.Client)
                    ) {
                        if (Assert.isNotEmptyString(this.redirectUrl)) {
                            this.authService.navigateToRedirectUrl(this.redirectUrl);
                        } else {
                            this.authService.navigateBasedOnAccountTypeId(this.authUser);
                        }
                    } else {
                        this.accountUsers = accountUsers;
                        this.accountTree = this.authService.accountTree;
                        if (Assert.isNotEmptyArray(this.accountTree)) {
                            this.accountTreeFormed = true;
                            this.parentTreeNode = this.accountTree[0];
                            this.clientSelected();
                        } else {
                            this.authService.navigateToOtherRoutes('noAccess');
                        }
                    }
                },
                error: error => {
                    this.loginButtonLoading = false;
                    // Check if it's a subscription expired error
                    if (error.message && error.message.toLowerCase().includes('subscription') && error.message.toLowerCase().includes('expired')) {
                        this.message.error('Subscription Expired', 'Your subscription is expired. Please contact admin.', {
                            nzDuration: 5000,
                        });
                        this.authService.navigateToOtherRoutes('subscriptionExpired');
                    } 
                },
            });
    }

    clientSelected(): void {
        if (this.parentTreeNode && Assert.isNotEmptyArray(this.parentTreeNode.children)) {
            this.childTreeNode = this.parentTreeNode.children[0];
            this.sendToSchool();
        } else {
            this.authService.navigateToOtherRoutes('noSchoolSelected');
        }
    }

    sendToSchool(): void {
        const au = this.accountUsers.find(au => au.accountId === this.childTreeNode?.value.id);
        if (au) {
            this.authService.switchAccount(au).subscribe((authUser: AuthUser) => {
                if (Assert.isNotEmptyString(this.redirectUrl)) {
                    this.authService.navigateToRedirectUrl(this.redirectUrl);
                } else {
                    this.authService.navigateBasedOnAccountTypeId(authUser);
                }
            });
        } else {
            this.authService.navigateToOtherRoutes('noSchoolSelected');
        }
    }

    goToForgotPassword(): void {
        this.router.navigate([AuthRoutes['forgotPassword']]);
    }
}
