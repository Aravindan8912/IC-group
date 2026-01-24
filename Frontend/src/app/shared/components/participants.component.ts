import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, TemplateRef } from '@angular/core';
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
    Validators,
} from '@angular/forms';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { Subscription } from 'rxjs';
import { Account } from 'src/app/models/account';
import { AccountUser } from 'src/app/models/account-user';
import { TrainingParticipant } from 'src/app/models/training';
import { Assert } from 'src/app/utilities/assert';
import { CustomValidators } from 'src/app/utilities/validators';

@Component({
    selector: 'app-participants',
    templateUrl: './participants.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: ParticipantsComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: ParticipantsComponent,
            multi: true,
        },
    ],
})
export class ParticipantsComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() gridCols = 4;
    @Input() accountUsers: AccountUser[] = [];
    @Input() accounts: Account[] = [];
    @Output() search = new EventEmitter<{ keyword: string; similar: boolean }>();
    @Output() import = new EventEmitter();
    formArray!: FormArray;
    linkParticipantName = '';

    private emptyFormArray = new Array<AbstractControl>();
    private formArrayS!: Subscription;
    private linkModalRef: NzModalRef | null = null;
    private linkIndex = 0;
    private linkModalOpen = false;

    get participantsForm(): FormGroup {
        return this.formArray as unknown as FormGroup;
    }

    constructor(
        private fb: FormBuilder,
        private modalService: NzModalService
    ) {}

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: TrainingParticipant[]) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    ngOnInit(): void {
        this.formArray = new FormArray(this.emptyFormArray);
        this.formArrayS = this.formArray.valueChanges.subscribe(value => {
            this.onChange(
                value.map((v: any) => {
                    if (!v.id) {
                        delete v.id;
                    }
                    return v;
                })
            );
        });
    }

    ngOnDestroy(): void {
        this.formArrayS.unsubscribe();
    }

    writeValue(value: Array<TrainingParticipant>) {
        if (Assert.isNotNull(value)) {
            this.formArray.clear();
            value = Assert.isEmptyArray(value) ? [] : value;
            value.forEach((x: TrainingParticipant) => this.addParticipant(x));
        }
    }

    registerOnChange(fn: (value: TrainingParticipant[]) => void): void {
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
        if (!this.formArray || this.formArray.valid) {
            return null;
        }

        const invalidRows: string[] = [];

        this.formArray.controls.forEach((control, index) => {
            const participantForm = control as FormGroup;
            if (participantForm.invalid) {
                const errors: string[] = [];
                const nameControl = participantForm.get('name');
                const telephoneControl = participantForm.get('telephone');

                if (nameControl?.invalid && nameControl.errors?.['required']) {
                    errors.push('Name required');
                }

                if (telephoneControl?.invalid && telephoneControl.errors?.['invalidPhoneNumber']) {
                    errors.push('Phone number invalid');
                }

                if (errors.length > 0) {
                    invalidRows.push(`${errors.join(' and ')} in row ${index + 1}`);
                }
            }
        });

        const errorMessage = invalidRows.length > 0 ? `${invalidRows.join('<BR />')}` : 'Some participants are invalid';

        return { invalidParticipant: errorMessage, value };
    }

    onInput(event: Event): void {
        const value = (event.target as HTMLInputElement).value;
        this.search.emit({ keyword: value, similar: false });
    }

    onNameChange(i: number, name: string): void {
        if (this.linkModalOpen) {
            return;
        }
        const accountUser = this.accountUsers.find(au => au.user.name === name);
        const participantForm = this.formArray.controls[i] as FormGroup;
        this.updateParticipantLink(accountUser, participantForm);
        this.onChange(this.formArray.value);
    }

    addParticipant(value = new TrainingParticipant()): FormGroup {
        const formGroup = this.fb.group({
            id: [value.id],
            trainingId: [value.trainingId],
            accountId: [value.accountId],
            accountName: [value.account?.name || ''],
            userId: [value.userId],
            name: [value.name, Validators.required],
            organization: [value.organization || ''],
            position: [value.position || ''],
            telephone: [value.telephone || '', [CustomValidators.phoneNumberValidator]],
            createUser: [{ linkToAccountId: 0 }],
        });
        this.formArray.push(formGroup);
        return formGroup;
    }

    removeParticipant(i: number): void {
        this.formArray.removeAt(i);
    }

    importParticipants(): void {
        this.import.emit();
    }

    isParticipantLinked(index: number): boolean {
        return Assert.isNotNull((this.formArray.controls[index] as FormGroup).value.accountId);
    }

    isParticipantCreate(index: number): boolean {
        return (this.formArray.controls[index] as FormGroup).value.createUser?.linkToAccountId !== 0;
    }

    getFieldValidationStatus(index: number, fieldName: string): string {
        const participantForm = this.formArray.controls[index] as FormGroup;
        const field = participantForm.get(fieldName);

        if (!field) return '';

        if (field.invalid && (field.dirty || field.touched)) {
            return 'error';
        } else if (field.valid && (field.dirty || field.touched)) {
            return 'success';
        }
        return '';
    }

    getFieldErrorMessage(index: number, fieldName: string): string {
        const participantForm = this.formArray.controls[index] as FormGroup;
        const field = participantForm.get(fieldName);

        if (!field || !field.invalid) {
            return '';
        }

        if (field.errors?.['required']) {
            return 'This field is required';
        }
        if (field.errors?.['invalidPhoneNumber']) {
            return field.errors?.['invalidPhoneNumber'] || 'Invalid phone number format';
        }

        return 'Field is invalid';
    }

    hasFieldError(index: number, fieldName: string): boolean {
        const participantForm = this.formArray.controls[index] as FormGroup;
        const field = participantForm.get(fieldName);
        return field ? field.invalid : false;
    }

    searchParticipant(index: number, tplContent: TemplateRef<object>): void {
        this.linkParticipantName = (this.formArray.controls[index] as FormGroup).value.name || '';
        this.linkIndex = index;
        if (this.linkModalRef) {
            this.linkModalRef.destroy();
        }
        this.linkModalRef = this.modalService.create({
            nzTitle: 'Link Participant',
            nzContent: tplContent,
            nzWidth: '600px',
            nzKeyboard: false,
            nzMaskClosable: false,
            nzOkText: null,
            nzCancelText: 'Close',
            nzOnCancel: () => {
                this.linkModalOpen = false;
            },
        });
        this.linkModalOpen = true;
        this.search.emit({ keyword: this.linkParticipantName, similar: true });
    }

    linkParticipant(accountUser: AccountUser): void {
        if (this.linkModalRef) {
            this.linkModalRef?.close();
        }
        const participantForm = this.formArray.controls[this.linkIndex] as FormGroup;
        this.updateParticipantLink(accountUser, participantForm);
        this.onChange(this.formArray.value);
        this.linkModalOpen = false;
    }

    createAccountUser(account: Account): void {
        if (this.linkModalRef) {
            this.linkModalRef?.close();
        }
        const participantForm = this.formArray.controls[this.linkIndex] as FormGroup;
        participantForm.controls['accountId'].patchValue(null);
        participantForm.controls['accountName'].patchValue('');
        participantForm.controls['userId'].patchValue(null);
        participantForm.controls['organization'].patchValue(account.name);
        participantForm.controls['createUser'].patchValue({ linkToAccountId: account.id });
        this.onChange(this.formArray.value);
        this.linkModalOpen = false;
    }

    private updateParticipantLink(accountUser: AccountUser | undefined, participantForm: FormGroup) {
        if (accountUser) {
            if (this.linkModalOpen) {
                participantForm.controls['name'].patchValue(accountUser.user.name, { emitEvent: false, onlySelf: true });
            }
            participantForm.controls['telephone'].patchValue(accountUser.user.telephones[0] || '');
            participantForm.controls['accountId'].patchValue(accountUser.accountId);
            participantForm.controls['accountName'].patchValue(accountUser.account.name);
            participantForm.controls['userId'].patchValue(accountUser.userId);
            participantForm.controls['organization'].patchValue(accountUser.account.name);
            participantForm.controls['position'].patchValue(accountUser.staffPosition?.name);
        } else {
            participantForm.controls['accountId'].patchValue(null);
            participantForm.controls['accountName'].patchValue('');
            participantForm.controls['userId'].patchValue(null);
        }
        participantForm.controls['createUser'].patchValue({ linkToAccountId: 0 });
    }
}
