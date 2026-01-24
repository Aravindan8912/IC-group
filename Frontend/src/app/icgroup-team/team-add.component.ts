import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subscription } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Role } from '../models/role';
import { State } from '../models/state';
import { getRoleIdsByAccountTypeId } from '../models/helpers/role.helper';
import { Assert } from '../utilities/assert';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { CustomValidators } from '../utilities/validators';
import { ICGroupTeamService } from './icgroup-team.service';
import { RoleService } from '../shared/services/role.service';

@Component({
    templateUrl: './team-add.component.html',
})
export class TeamAddComponent implements OnInit, OnDestroy {
    states: State[] = [];
    roles: Role[] = [];
    teamRoleIds: number[] = getRoleIdsByAccountTypeId(this.authService.getAccountTypeId());
    passwordVisible = false;
    accountUserForm!: FormGroup;
    userForm!: FormGroup;
    private subscriptions: Array<Subscription> = [];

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
            roleId: [null, [Validators.required]],
            user: this.fb.group({
                userName: ['', [Validators.required, CustomValidators.emailValidator]],
                password: ['', [Validators.required, CustomValidators.passwordValidator]],
                confirmPassword: ['', [CustomValidators.compareValidator('password')]],
                emails: [[], [Validators.required, Validators.min(1)]],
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
        const userNameS = this.userForm.controls['userName'].valueChanges.subscribe(value => {
            this.userForm.controls['emails'].patchValue([value]);
        });
        const roleS = this.userForm.controls['roleId'].valueChanges.subscribe(value => {
            this.accountUserForm.controls['roleId'].patchValue(value);
        });
        this.subscriptions.push(userNameS, roleS);
    }

    ngOnInit(): void {
        this.roleService.getAll().subscribe((roles: Role[]) => {
            this.roles = roles.filter(r => this.teamRoleIds.includes(r.id));
            this.userForm.controls['roleId'].patchValue(Assert.isNotEmptyArray(this.roles) ? this.roles[0].id : null);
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
        const userToCreate = this.accountUserForm.value;
        delete userToCreate.user.roleId;
        this.teamService.create(userToCreate).subscribe({
            next: () => {
                this.message.success(Messages.icgroupTeamUserCreateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.accountUserForm),
        });
    }

    cancel(): void {
        this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
    }
}
