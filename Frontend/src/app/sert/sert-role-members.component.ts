import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import {
    AbstractControl,
    ControlValueAccessor,
    FormArray,
    FormBuilder,
    FormControl,
    FormGroup,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    Validator,
} from '@angular/forms';
import { BehaviorSubject, Subscription, debounceTime, filter, switchMap } from 'rxjs';
import { Assert } from '../utilities/assert';
import { SertGroup, SertUserType } from '../models/types/sert.type';
import { RosterService } from '../roster/roster.service';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { SertRole } from '../models/sert-role';
import { SertPositionValidationService } from './sert-position-validation.service';
import { NzModalService } from 'ng-zorro-antd/modal';

@Component({
    selector: 'app-sert-role-members',
    templateUrl: './sert-role-members.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: SertRoleMembersComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: SertRoleMembersComponent,
            multi: true,
        },
    ],
})
export class SertRoleMembersComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() accountId!: number;
    @Input() sertGroupTree!: SertGroup[];
    @Input() sertRoles!: SertRole[];
    @Input() teamName!: string;
    @Input() sertRole!: SertRole;
    @Input() assignedUsers!: AccountUser[];

    formArray!: FormArray;
    roster: AccountUser[] = [];

    private emptyFormArray = new Array<AbstractControl>();
    private formArrayS!: Subscription;
    private searchRChange$ = new BehaviorSubject('');

    get membersForm(): FormGroup {
        return this.formArray as unknown as FormGroup;
    }

    constructor(
        private fb: FormBuilder,
        private rosterService: RosterService,
        private positionValidationService: SertPositionValidationService,
        private modalService: NzModalService
    ) {}

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: SertUserType[]) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    ngOnInit(): void {
        this.formArray = new FormArray(this.emptyFormArray);
        this.formArrayS = this.formArray.valueChanges.subscribe(value => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            this.onChange((value || []).map((v: any) => ({ roleId: v.roleId, userId: v.userId, order: v.order })));
        });
        const tableSearchR = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        this.searchRChange$
            .asObservable()
            .pipe(
                debounceTime(500),
                filter((searchKey: string) => Assert.isNotEmptyString(searchKey)),
                switchMap((searchkey: string) => {
                    tableSearchR.search.value = searchkey;
                    tableSearchR.search.accountId = this.accountId;
                    return this.rosterService.getAllAtOnce(tableSearchR);
                })
            )
            .subscribe((tableData: NzTableData<AccountUser>) => (this.roster = tableData.data));
    }

    ngOnDestroy(): void {
        this.formArrayS.unsubscribe();
    }

    writeValue(value: Array<SertUserType>) {
        if (Assert.isNotNull(value)) {
            this.formArray.clear();
            value = Assert.isEmptyArray(value) ? [{ roleId: this.sertRole.id, userId: null, order: 1, active: true }] : value;
            value.forEach((x: SertUserType) => this.addMember(x));
        }
    }

    registerOnChange(fn: (value: SertUserType[]) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(disabled: boolean): void {
        if (disabled) {
            this.formArray.disable();
        } else {
            this.formArray.enable();
        }
    }

    validate({ value }: FormControl) {
        return !this.formArray || this.formArray.valid ? null : { invalidMember: 'Some members are invalid', value };
    }

    onInput(event: Event): void {
        const value = (event.target as HTMLInputElement).value;
        this.searchRChange$.next(value);
    }

    onNameChange(i: number, name: string): void {
        const accountUser = this.roster.find(r => r.user.name === name);
        const memberForm = this.formArray.controls[i] as FormGroup;
        if (accountUser) {
            const cannotFillPosition = this.cannotFillPosition(accountUser.user.id);
            if (i === 0 && cannotFillPosition.cannotFill) {
                // If the user cannot fill the position, show an error message
                this.modalService.error({
                    nzTitle: 'Cannot Fill Position',
                    nzContent: cannotFillPosition.message,
                    nzOnOk: () => {
                        // Handle the OK button click
                    },
                });
                memberForm.controls['name'].patchValue('');
                return;
            }
            memberForm.controls['userId'].patchValue(accountUser.user.id);
            memberForm.controls['telephone'].patchValue(accountUser.user.telephones[0]);
            memberForm.controls['radio'].patchValue(accountUser.customData.radio);
            memberForm.controls['roomNumber'].patchValue(accountUser.customData.roomNumber);
        } else {
            memberForm.controls['userId'].patchValue(null);
            memberForm.controls['telephone'].patchValue('');
            memberForm.controls['radio'].patchValue('');
            memberForm.controls['roomNumber'].patchValue('');
        }
    }

    addMember(value: SertUserType = { roleId: this.sertRole.id, userId: null, order: 0, active: true }): FormGroup {
        const accountUser = this.assignedUsers.find(au => au.userId === value.userId);
        const formGroup = this.fb.group({
            roleId: [value.roleId],
            userId: [value.userId],
            order: [value.order > 0 ? value.order : this.formArray.length + 1],
            name: [accountUser?.user.name || ''],
            telephone: [accountUser?.user.telephones[0] || ''],
            radio: [accountUser?.customData.radio || ''],
            roomNumber: [accountUser?.customData.roomNumber || ''],
        });
        this.formArray.push(formGroup);
        return formGroup;
    }

    removeMember(i: number): void {
        this.formArray.removeAt(i);
        this.formArray.controls.forEach((control, index) => {
            const orderControl = control.get('order');
            if (orderControl) {
                orderControl.setValue(index + 1);
            }
        });
    }

    cannotFillPosition(userId: number): { cannotFill: boolean; message: string } {
        const targetSertRole = this.sertRole;
        const currentUserSertRole = this.findUserInSertGroup(userId);
        if (!currentUserSertRole) {
            return { cannotFill: false, message: '' };
        }

        const currentSertRole = this.getSertRole(currentUserSertRole);
        return this.positionValidationService.cannotFillPosition(targetSertRole, currentSertRole);
    }

    getSertRole(sertUser: SertUserType): SertRole | null {
        return this.sertRoles.find(sr => sr.id === sertUser.roleId) || null;
    }

    findUserInSertGroup(userId: number): SertUserType | null {
        if (Assert.isEmptyArray(this.sertGroupTree)) {
            return null;
        }
        for (const group of this.sertGroupTree) {
            for (const team of group.teams) {
                const user = team.users.find((user, index) => user.userId === userId && index === 0);
                if (user) {
                    return user;
                }
            }
        }
        return null;
    }
}
