import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subscription, forkJoin } from 'rxjs';
import { State } from '../models/state';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { AccountService } from './account.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { Account } from '../models/account';
import { StateService } from '../shared/services/state.service';
import { NumberHelper } from '../utilities/number.helper';
import {
    AccountStructure,
    RoleKeys,
    RoleProperties,
    convertFromAccountStructure,
    convertToAccountStructure,
    getRoleIdFromRoleKey,
    getRoleProperty,
} from '../models/helpers/account.helper';
import { Assert } from '../utilities/assert';
import { Roles } from '../models/helpers/role.helper';

@Component({
    templateUrl: './account-edit.component.html',
})
export class AccountEditComponent implements OnInit, OnDestroy {
    states: State[] = [];
    form!: FormGroup;
    accountId!: number;
    private subscriptions: Array<Subscription> = [];
    private accountStructure: AccountStructure;
    private roleKeys: RoleKeys[] = ['Principal', 'ITAdmin'];

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private stateService: StateService,
        private service: AccountService,
        private message: NzNotificationService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.params['schoolId']) || 0;
        this.accountStructure = convertToAccountStructure(new Account(), this.roleKeys);
        this.form = this.fb.group({
            account: this.fb.group({
                id: [null, Validators.required],
                parentAccountId: [null],
                accountTypeId: [AccountTypeId.School, Validators.required],
                name: ['', [Validators.required]],
                gradeFrom: [''],
                gradeTo: [''],
                enrollments: [0],
                addresses: [[]],
                onboardingStatus: [{}],
            }),
        });
        const accountForm = this.form.controls['account'] as FormGroup;
        const accountTypeIdS = accountForm.controls['accountTypeId'].valueChanges.subscribe(value => {
            switch (value) {
                case AccountTypeId.School:
                    accountForm.controls['gradeFrom'].enable();
                    accountForm.controls['gradeTo'].enable();
                    accountForm.controls['enrollments'].enable();
                    break;
                case AccountTypeId.District:
                default:
                    accountForm.controls['gradeFrom'].disable();
                    accountForm.controls['gradeTo'].disable();
                    accountForm.controls['enrollments'].disable();
                    accountForm.controls['gradeFrom'].patchValue('');
                    accountForm.controls['gradeTo'].patchValue('');
                    accountForm.controls['enrollments'].patchValue(0);
            }
        });

        this.subscriptions.push(accountTypeIdS);
    }

    ngOnInit(): void {
        forkJoin([this.stateService.getAll(), this.service.get(this.accountId)]).subscribe({
            next: ([states, account]) => {
                this.states = states;
                this.accountStructure = convertToAccountStructure(account, this.roleKeys);
                this.form.patchValue(this.accountStructure);
                (account.accountUsers || []).forEach(accountUser => {
                    const roleName = Roles[accountUser.roleId] as keyof RoleProperties;
                    this.addUser(roleName);
                });
            },
        });
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    addUser(roleKey: RoleKeys): void {
        if (Assert.isNotNull(this.form.controls[roleKey])) {
            return;
        }
        this.form.addControl(roleKey, new FormControl(getRoleProperty(this.accountStructure, roleKey), [Validators.required]));
    }

    removeUser(roleKey: RoleKeys): void {
        if (Assert.isNull(this.form.controls[roleKey])) {
            return;
        }
        this.form.removeControl(roleKey);
    }

    userExist(roleKey: RoleKeys): boolean {
        return Assert.isNotNull(this.form.controls[roleKey]);
    }

    getRoleId(roleKey: RoleKeys): number {
        return getRoleIdFromRoleKey(roleKey);
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.form);
        if (!this.form.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        const accountToUpdate = convertFromAccountStructure(this.form.getRawValue());
        this.service.update(this.accountId, accountToUpdate).subscribe({
            next: () => {
                this.message.success(Messages.accountUpdateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../view'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.form),
        });
    }

    cancel(): void {
        this.router.navigate(['../view'], { relativeTo: this.activatedRoute });
    }
}
