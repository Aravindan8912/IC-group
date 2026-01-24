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
    Validators,
} from '@angular/forms';
import { Subscription } from 'rxjs';
import { ExternalUser, ExternalUsersArrayOptions } from 'src/app/models/types/external-user.type';
import { Assert } from 'src/app/utilities/assert';

@Component({
    selector: 'app-external-users',
    templateUrl: './external-users.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: ExternalUsersComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: ExternalUsersComponent,
            multi: true,
        },
    ],
})
export class ExternalUsersComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() options: ExternalUsersArrayOptions = {
        allowEmptyArray: false,
        requireName: false,
        requireOrganization: false,
        enableAutocomplete: false,
        nameOptions: [],
        organizationOptions: [],
    };

    formArray!: FormArray;

    private emptyFormArray = new Array<AbstractControl>();
    private formArrayS!: Subscription;

    get membersForm(): FormGroup {
        return this.formArray as unknown as FormGroup;
    }

    constructor(private fb: FormBuilder) {}

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: ExternalUser[]) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    ngOnInit(): void {
        this.formArray = new FormArray(this.emptyFormArray);
        this.formArrayS = this.formArray.valueChanges.subscribe(value => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            this.onChange((value || []).map((v: any) => ({ name: v.name, organization: v.organization })));
        });
    }

    ngOnDestroy(): void {
        this.formArrayS.unsubscribe();
    }

    writeValue(value: Array<ExternalUser>) {
        if (Assert.isNotNull(value)) {
            this.formArray.clear();
            value = Assert.isEmptyArray(value) && !this.options.allowEmptyArray ? [{ name: '', organization: '' }] : value;
            value.forEach((x: ExternalUser) => this.addMember(x));
        }
    }

    registerOnChange(fn: (value: ExternalUser[]) => void): void {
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

    addMember(value: ExternalUser = { name: '', organization: '' }): FormGroup {
        const formGroup = this.fb.group({
            name: [value.name, this.options.requireName ? [Validators.required] : []],
            organization: [value.organization, this.options.requireOrganization ? [Validators.required] : []],
        });
        this.formArray.push(formGroup);
        return formGroup;
    }

    removeMember(i: number): void {
        this.formArray.removeAt(i);
    }

    // Methods for autocomplete filtering
    getFilteredNameOptions(inputValue: string): string[] {
        if (!this.options.enableAutocomplete || !this.options.nameOptions?.length) {
            return [];
        }
        return this.options.nameOptions.filter(option => option.toLowerCase().indexOf(inputValue.toLowerCase()) !== -1);
    }

    getFilteredOrganizationOptions(inputValue: string): string[] {
        if (!this.options.enableAutocomplete || !this.options.organizationOptions?.length) {
            return [];
        }
        return this.options.organizationOptions.filter(option => option.toLowerCase().indexOf(inputValue.toLowerCase()) !== -1);
    }
}
