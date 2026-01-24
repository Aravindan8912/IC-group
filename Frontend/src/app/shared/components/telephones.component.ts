import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import {
    AbstractControl,
    ControlValueAccessor,
    FormArray,
    FormControl,
    FormGroup,
    NG_VALIDATORS,
    NG_VALUE_ACCESSOR,
    Validator,
    Validators,
} from '@angular/forms';
import { Subscription } from 'rxjs';
import { PhoneType } from 'src/app/models/types/phone.type';
import { Assert } from 'src/app/utilities/assert';
import { StringHelper } from 'src/app/utilities/string.helper';
import { CustomValidators } from 'src/app/utilities/validators';

@Component({
    selector: 'app-telephones',
    templateUrl: './telephones.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: TelephonesComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: TelephonesComponent,
            multi: true,
        },
    ],
})
export class TelephonesComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() gridCols = 4;
    @Input() required = false;
    formArray!: FormArray;

    private emptyFormArray = new Array<AbstractControl>();
    private formArrayS!: Subscription;

    get telephonesForm(): FormGroup {
        return this.formArray as unknown as FormGroup;
    }

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: string[]) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    ngOnInit(): void {
        this.formArray = new FormArray(this.emptyFormArray);
        this.formArrayS = this.formArray.valueChanges.subscribe(value => {
            this.onChange(value.map((v: PhoneType) => StringHelper.formatTelephoneNumberAndExtension(v)));
        });
    }

    ngOnDestroy(): void {
        this.formArrayS.unsubscribe();
    }

    writeValue(value: Array<string>) {
        if (Assert.isNotNull(value)) {
            this.formArray.clear();
            value = Assert.isEmptyArray(value) ? [''] : value;
            value.forEach((x: string) => this.addTelephone(x));
        }
    }

    registerOnChange(fn: (value: string[]) => void): void {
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
        return !this.formArray || this.formArray.valid ? null : { invalidPhoneNumber: 'Some numbers are invalid', value };
    }

    addTelephone(value = ''): AbstractControl {
        const phoneForm = new FormGroup({
            telephoneNumber: new FormControl(
                value,
                this.required ? [Validators.required, CustomValidators.phoneNumberValidator] : [CustomValidators.phoneNumberValidator]
            ),
            extension: new FormControl(''),
        });

        const phoneParts = value.split(' Ext. ');
        const telephoneNumber = phoneParts[0] || '';
        const extension = phoneParts[1] || '';

        phoneForm.setValue({
            telephoneNumber,
            extension,
        });

        this.formArray.push(phoneForm);
        return phoneForm;
    }

    removeTelephone(i: number): void {
        this.formArray.removeAt(i);
    }
}
