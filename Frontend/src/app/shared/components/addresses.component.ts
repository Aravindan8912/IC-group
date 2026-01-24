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
} from '@angular/forms';
import { Subscription } from 'rxjs';
import { AccountAddress } from 'src/app/models/account-address';
import { State } from 'src/app/models/state';
import { Assert } from 'src/app/utilities/assert';

@Component({
    selector: 'app-addresses',
    templateUrl: './addresses.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: AddressesComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: AddressesComponent,
            multi: true,
        },
    ],
})
export class AddressesComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() states: State[] = [];
    formArray!: FormArray;

    private emptyFormArray = new Array<AbstractControl>();
    private formArrayS!: Subscription;

    get addressesForm(): FormGroup {
        return this.formArray as unknown as FormGroup;
    }

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: AccountAddress[]) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    ngOnInit(): void {
        this.formArray = new FormArray(this.emptyFormArray);
        this.formArrayS = this.formArray.valueChanges.subscribe(value => {
            this.onChange(value);
        });
    }

    ngOnDestroy(): void {
        this.formArrayS.unsubscribe();
    }

    writeValue(value: Array<AccountAddress>) {
        if (Assert.isNotNull(value)) {
            this.formArray.clear();
            value = Assert.isEmptyArray(value) ? [new AccountAddress()] : value;
            value.forEach((aa: AccountAddress) => this.addAccountAddress(aa));
        }
    }

    registerOnChange(fn: (value: AccountAddress[]) => void): void {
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
        return !this.formArray || this.formArray.valid ? null : { invalidAddress: 'One of the address is invalid', value };
    }

    addAccountAddress(value: AccountAddress = new AccountAddress()): FormControl {
        const formControl = new FormControl(value);
        this.formArray.push(formControl);
        return formControl;
    }

    removeAccountAddress(i: number): void {
        this.formArray.removeAt(i);
    }
}
