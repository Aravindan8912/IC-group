import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { UserService } from './user.service';
import { User, UserSearch } from '../models/user';
import { NzTableSearch, NzTableData } from '../utilities/nz-table.adapter';
import {
    ControlValueAccessor,
    FormBuilder,
    FormControl,
    FormGroup,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    Validator,
    Validators,
} from '@angular/forms';
import { CustomValidators } from '../utilities/validators';
import { Assert } from '../utilities/assert';
import { Subscription, forkJoin } from 'rxjs';
import { AccountUser } from '../models/account-user';
import { State } from '../models/state';
import { StateService } from '../shared/services/state.service';
import { StaffPosition, StaffPositionSearch } from '../models/staff-position';
import { StaffType } from '../models/staff-type';
import { StaffTypeService } from '../shared/services/staff-type.service';
import { StaffPositionService } from '../roster/staff-position.service';
import { StaffTypeComponent } from '../shared/components/staff-type.component';
import { StaffPositionComponent } from '../shared/components/staff-position.component';
import { NzModalService } from 'ng-zorro-antd/modal';
import { TypeaheadHelper } from '../utilities/typeahead.helper';
import { DeepPartial } from '../models/types/utils.type';

@Component({
    selector: 'app-account-user',
    templateUrl: './account-user.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: AccountUserComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: AccountUserComponent,
            multi: true,
        },
    ],
})
export class AccountUserComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() accountId!: number;
    @Input() roleId!: number;
    @Input() showTitle = false;
    @Input() addressRequired = true;
    @Input() showFields: 'basic' | 'extended' = 'basic';
    @Input() gridCols = 3;
    states: State[] = [];
    tableSearch!: NzTableSearch<UserSearch>;
    tableData: NzTableData<User> = new NzTableData<User>();
    staffTypes: StaffType[] = [];
    staffPositions: StaffPosition[] = [];
    selectedStaffPosition: StaffPosition | null = null;
    form!: FormGroup;
    userForm!: FormGroup;
    customDataForm!: FormGroup;
    selectedUser: User | null = null;
    passwordVisible = false;
    private subscriptions: Subscription[] = [];
    private userTypeaheadHelper: TypeaheadHelper<User, UserSearch, UserService>;
    private emptyNewAccountUser = () =>
        ({
            accountId: this.accountId,
            user: { userName: '', emails: [], name: '', telephones: [], address: null, password: null, confirmPassword: null },
            roleId: this.roleId,
            staffTypeId: null,
            staffPositionId: null,
            staffPositionAccountId: null,
            specificRole: '',
            customData: {
                title: '',
                idNumber: '',
                radio: '',
                roomNumber: '',
                hireDate: '',
                departureDate: '',
            },
        }) as DeepPartial<AccountUser>;
    private accountUser: AccountUser | null = null;

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: User | object) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    compareUser = (aOne: User | null, aTwo: User | null): boolean => {
        return (aOne === null && aTwo === null) || (aOne !== null && aTwo != null && aOne.id === aTwo.id);
    };

    spCompareWith: (o1: StaffPosition, o2: StaffPosition) => boolean = (o1, o2) => this.compareStaffPositions(o1, o2);

    constructor(
        private fb: FormBuilder,
        private service: UserService,
        private stateService: StateService,
        private staffTypeService: StaffTypeService,
        private staffPositionService: StaffPositionService,
        private modalService: NzModalService
    ) {
        this.form = this.fb.group({
            accountId: [null],
            userId: [null],
            roleId: [null, Validators.required],
            user: this.fb.group({
                id: [null],
                userName: ['', [CustomValidators.emailValidator]],
                password: [null, [CustomValidators.passwordValidator]],
                confirmPassword: [null, [CustomValidators.compareValidator('password')]],
                emails: [[]],
                name: ['', [Validators.required]],
                telephones: [[], [Validators.min(1)]],
                address: [null],
            }),
            staffTypeId: [null],
            staffPositionId: [null],
            staffPositionAccountId: [null],
            specificRole: [''],
            customData: this.fb.group({
                title: [''],
                idNumber: [''],
                radio: [''],
                roomNumber: [''],
                hireDate: [''],
                departureDate: [''],
            }),
        });
        this.userForm = this.form.controls['user'] as FormGroup;
        this.customDataForm = this.form.controls['customData'] as FormGroup;
        const userNameS = this.userForm.controls['userName'].valueChanges.subscribe(value => {
            this.userForm.controls['emails'].patchValue([value]);
        });
        const formS = this.form.valueChanges.subscribe(value => {
            this.onChange(value);
        });
        this.subscriptions.push(userNameS, formS);

        this.tableSearch = new NzTableSearch<UserSearch>(new UserSearch(), 'name');
        this.userTypeaheadHelper = new TypeaheadHelper<User, UserSearch, UserService>(this.service);
        this.subscriptions.push(
            this.userTypeaheadHelper.getResults().subscribe((data: NzTableData<User>) => {
                this.tableData = data;
            })
        );
    }

    ngOnInit() {
        this.stateService.getAll().subscribe((states: State[]) => {
            this.states = states;
        });
        if (this.showFields === 'extended') {
            const tableSearchSP = new NzTableSearch<StaffPositionSearch>(new StaffPositionSearch(), 'sortOrder');
            tableSearchSP.search.accountId = this.accountId;
            forkJoin([this.staffTypeService.getAllAtOnce(), this.staffPositionService.getICGAllAtOnce(tableSearchSP)]).subscribe({
                next: ([staffTypes, staffPositions]) => {
                    this.staffTypes = staffTypes.data;
                    this.staffPositions = staffPositions.data;
                    this.selectedStaffPosition =
                        this.staffPositions.find(sp =>
                            this.compareStaffPositions(sp, {
                                id: this.accountUser?.staffPositionId,
                                idByAccountId: this.accountUser?.staffPositionAccountId,
                            } as StaffPosition)
                        ) || null;
                    if (this.selectedStaffPosition) {
                        this.onStaffPositionChange(this.selectedStaffPosition);
                    }
                },
            });
        }
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
        this.userTypeaheadHelper.unsubscribe();
    }

    writeValue(value: AccountUser) {
        this.accountUser = value;
        if (Assert.isNotNull(value)) {
            this.form.patchValue(value);
            if (value.userId) {
                const findUser = this.tableData.data.find(u => u.id === value.userId);
                if (!findUser) {
                    this.tableData.data.push(value.user);
                }
                this.selectedUser = this.tableData.data.find(u => u.id === value.userId) || null;
            }
        } else {
            this.form.patchValue(Object.assign({}, this.emptyNewAccountUser()));
        }
    }

    registerOnChange(fn: (value: User | object) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    validate({ value }: FormControl) {
        return !this.form || this.form.valid ? null : { invalidUser: 'User is invalid', value };
    }

    onUserTypeahead(key: string): void {
        this.tableSearch.search.value = key;
        this.userTypeaheadHelper.search(this.tableSearch);
    }

    onUserSelected(user: User | null): void {
        if (user) {
            this.userForm.patchValue(user);
            this.userForm.controls['password'].patchValue(null);
            this.userForm.controls['confirmPassword'].patchValue(null);
            this.form.controls['userId'].patchValue(user.id);
            this.form.controls['staffTypeId'].patchValue(null);
            this.selectedStaffPosition = null;
            this.form.controls['staffPositionId'].patchValue(null);
            this.form.controls['staffPositionAccountId'].patchValue(null);
            this.form.controls['specificRole'].patchValue('');
            this.customDataForm.controls['title'].patchValue('');
            this.customDataForm.controls['idNumber'].patchValue('');
            this.customDataForm.controls['radio'].patchValue('');
            this.customDataForm.controls['roomNumber'].patchValue('');
            this.customDataForm.controls['hireDate'].patchValue('');
            this.customDataForm.controls['departureDate'].patchValue('');
        } else {
            this.selectedStaffPosition = null;
            this.form.reset(Object.assign({}, this.emptyNewAccountUser()));
        }
    }

    onStaffTypeChange(id: number): void {
        if (id === 0) {
            const rtModalRef = this.modalService.create<StaffTypeComponent, unknown, StaffType>({
                nzTitle: 'Add New Type',
                nzContent: StaffTypeComponent,
                nzFooter: null,
            });
            rtModalRef.afterClose.subscribe((staffType: StaffType | undefined) => {
                if (!staffType) {
                    this.form.controls['staffTypeId'].setValue(null);
                    return;
                }
                this.staffTypes.push(staffType);
                this.staffTypes.sort((a, b) => a.name.localeCompare(b.name));
                this.form.controls['staffTypeId'].setValue(staffType.id);
            });
        }
    }

    onStaffPositionChange(staffPosition: StaffPosition | undefined | null): void {
        if (staffPosition === null) {
            return;
        }
        if (staffPosition === undefined) {
            const rtModalRef = this.modalService.create<StaffPositionComponent, unknown, StaffPosition>({
                nzTitle: 'Add New Position',
                nzContent: StaffPositionComponent,
                nzFooter: null,
            });
            rtModalRef.afterClose.subscribe((staffPosition: StaffPosition | undefined) => {
                if (!staffPosition) {
                    this.form.controls['staffPositionId'].setValue(null);
                    return;
                }
                this.staffPositions.push(staffPosition);
                this.staffPositions.sort((a, b) => a.name.localeCompare(b.name));
                this.form.controls['staffPositionId'].setValue(staffPosition.id);
                this.form.controls['staffPositionAccountId'].patchValue(null);
            });
        } else {
            const fSP = this.staffPositions.find(sp => this.compareStaffPositions(sp, staffPosition));
            this.form.controls['staffPositionId'].patchValue(fSP?.id || null);
            this.form.controls['staffPositionAccountId'].patchValue(fSP?.idByAccountId || null);
        }
    }

    private compareStaffPositions(pos1: StaffPosition | null | undefined, pos2: StaffPosition | null | undefined): boolean {
        if (pos1 === null || pos1 === undefined || pos2 === null || pos2 === undefined) {
            return false;
        }

        return pos1.id === pos2.id;
    }
}
