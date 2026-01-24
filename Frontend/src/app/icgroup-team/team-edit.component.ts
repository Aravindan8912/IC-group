import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subscription, mergeMap } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Role } from '../models/role';
import { State } from '../models/state';
import { getRoleIdsByAccountTypeId } from '../models/helpers/role.helper';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { CustomValidators } from '../utilities/validators';
import { ICGroupTeamService } from './icgroup-team.service';
import { RoleService } from '../shared/services/role.service';
import { NumberHelper } from '../utilities/number.helper';
import { AccountUser } from '../models/account-user';
import { EmailsComponent } from '../shared/components/emails.component';

@Component({
    templateUrl: './team-edit.component.html',
})
export class TeamEditComponent implements OnInit, OnDestroy {
    @ViewChild('tplEmails') emailsComponent!: EmailsComponent;
    states: State[] = [];
    roles: Role[] = [];
    teamRoleIds: number[] = getRoleIdsByAccountTypeId(this.authService.getAccountTypeId());
    passwordVisible = false;
    accountUserForm!: FormGroup;
    userForm!: FormGroup;
    accountUser: AccountUser | null = null;
    private subscriptions: Array<Subscription> = [];
    private userId = 0;

    get emails(): FormArray {
        return this.userForm.controls['emails'] as FormArray;
    }

    get telephones(): FormArray {
        return this.userForm.controls['telephones'] as FormArray;
    }

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private roleService: RoleService,
        private authService: AuthService,
        private teamService: ICGroupTeamService,
        private message: NzNotificationService
    ) {
        this.accountUserForm = this.fb.group({
            accountId: [null, [Validators.required]],
            userId: [null, [Validators.required]],
            roleId: [null, [Validators.required]],
            user: this.fb.group({
                id: [null, [Validators.required]],
                userName: ['', [Validators.required, CustomValidators.emailValidator]],
                password: [null, [CustomValidators.passwordValidator]],
                confirmPassword: [null, [CustomValidators.compareValidator('password')]],
                emails: [[], [Validators.min(1)]],
                name: ['', [Validators.required]],
                telephones: [[], [Validators.min(1)]],
                photo: [null],
                certifications: [[]],
                roleId: [null, [Validators.required]],
            }),
            customData: this.fb.group({
                title: [''],
                idNumber: [''],
                radio: [''],
                roomNumber: [''],
            }),
        });
        this.userForm = this.accountUserForm.controls['user'] as FormGroup;

        const roleS = this.userForm.controls['roleId'].valueChanges.subscribe(value => {
            this.accountUserForm.controls['roleId'].patchValue(value);
        });
        this.subscriptions.push(roleS);
    }

    ngOnInit(): void {
        this.roleService
            .getAll()
            .pipe(
                mergeMap((roles: Role[]) => {
                    this.roles = roles.filter(r => this.teamRoleIds.includes(r.id));
                    return this.activatedRoute.paramMap;
                }),
                mergeMap((paramMap: ParamMap) => {
                    this.userId = NumberHelper.toNumber(paramMap.get('userId'));
                    return this.teamService.get(this.userId);
                })
            )
            .subscribe((accountUser: AccountUser) => {
                this.accountUser = accountUser;
                this.accountUserForm.patchValue(accountUser);
                this.userForm.controls['roleId'].patchValue(accountUser.roleId);
            });
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.accountUserForm);
        if (!this.accountUserForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        const userToUpdate = this.accountUserForm.value;
        delete userToUpdate.user.roleId;
        this.teamService.update(this.userId, userToUpdate).subscribe({
            next: () => {
                this.message.success(Messages.icgroupTeamUserUpdateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.accountUserForm),
        });
    }

    cancel(): void {
        this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
    }

    deactivate(): void {
        this.teamService.delete(this.userId).subscribe({
            next: () => {
                this.message.success(Messages.icgroupTeamUserDeactivateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
            },
        });
    }
}
