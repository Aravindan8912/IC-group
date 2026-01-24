import { Component, OnDestroy, OnInit } from '@angular/core';
import { ControlValueAccessor, FormControl, FormGroup, NG_VALIDATORS, NG_VALUE_ACCESSOR, Validator } from '@angular/forms';
import { Subscription } from 'rxjs';
import { PhoneType } from 'src/app/models/types/phone.type';
import { Assert } from 'src/app/utilities/assert';
import { StringHelper } from 'src/app/utilities/string.helper';
import { CustomValidators } from 'src/app/utilities/validators';

@Component({
    selector: 'app-telephone',
    templateUrl: './telephone.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: TelephoneComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: TelephoneComponent,
            multi: true,
        },
    ],
})
export class TelephoneComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    telephoneForm!: FormGroup;
    private formS!: Subscription;

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: string) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    ngOnInit(): void {
        this.telephoneForm = new FormGroup({
            telephoneNumber: new FormControl('', [CustomValidators.phoneNumberValidator]),
            extension: new FormControl(''),
        });

        this.formS = this.telephoneForm.valueChanges.subscribe(value => {
            const formattedValue = StringHelper.formatTelephoneNumberAndExtension(value);
            this.onChange(formattedValue);
        });
    }

    ngOnDestroy(): void {
        this.formS.unsubscribe();
    }

    writeValue(value: string): void {
        if (Assert.isNotNull(value)) {
            // Parse the formatted string back to phone and extension
            const phoneData = this.parseFormattedPhone(value);
            this.telephoneForm.patchValue(phoneData, { emitEvent: false });
        }
    }

    registerOnChange(fn: (value: string) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(disabled: boolean): void {
        if (disabled) {
            this.telephoneForm.disable();
        } else {
            this.telephoneForm.enable();
        }
    }

    validate({ value }: FormControl) {
        return !this.telephoneForm || this.telephoneForm.valid ? null : { invalidPhoneNumber: 'Phone number is invalid', value };
    }

    private parseFormattedPhone(formattedPhone: string): PhoneType {
        if (!formattedPhone) {
            return { telephoneNumber: '', extension: '' };
        }

        // Split on 'Ext.' to separate phone and extension
        const parts = formattedPhone.split(' Ext. ');
        return {
            telephoneNumber: parts[0] || '',
            extension: parts[1] || '',
        };
    }
}
