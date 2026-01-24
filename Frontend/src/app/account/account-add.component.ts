import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subscription } from 'rxjs';
import { State } from '../models/state';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { AccountService } from './account.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { Account } from '../models/account';
import { StateService } from '../shared/services/state.service';
import { NumberHelper } from '../utilities/number.helper';
import {
    RoleKeys,
    convertFromAccountStructure,
    convertToAccountStructure,
    getRoleIdFromRoleKey,
    getRoleProperty,
} from '../models/helpers/account.helper';
import { Assert } from '../utilities/assert';

@Component({
    templateUrl: './account-add.component.html',
})
export class AccountAddComponent implements OnInit, OnDestroy {
    states: State[] = [];
    form!: FormGroup;
    private accountStructure = convertToAccountStructure(new Account(), ['Principal', 'ITAdmin']);
    private subscriptions: Array<Subscription> = [];

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private stateService: StateService,
        private service: AccountService,
        private message: NzNotificationService
    ) {
        const parentAccountId = NumberHelper.toNumber(this.activatedRoute.parent?.parent?.snapshot.params['clientId']) || 0;

        this.form = this.fb.group({
            account: this.fb.group({
                parentAccountId: [parentAccountId],
                accountTypeId: [AccountTypeId.School, Validators.required],
                name: ['', [Validators.required]],
                gradeFrom: [''],
                gradeTo: [''],
                enrollments: [0],
                addresses: [[]],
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
        this.stateService.getAll().subscribe((states: State[]) => {
            this.states = states;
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
        const accountToCreate = convertFromAccountStructure(this.form.getRawValue());
        this.service.create(accountToCreate).subscribe({
            next: () => {
                this.message.success(Messages.accountCreateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.form),
        });
    }

    cancel(): void {
        this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
    }
}
