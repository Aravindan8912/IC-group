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
import { Assert } from 'src/app/utilities/assert';

@Component({
    selector: 'app-emails',
    templateUrl: './emails.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: EmailsComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: EmailsComponent,
            multi: true,
        },
    ],
})
export class EmailsComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() gridCols = 4;
    formArray!: FormArray;

    private emptyFormArray = new Array<AbstractControl>();
    private formArrayS!: Subscription;

    get emailsForm(): FormGroup {
        return this.formArray as unknown as FormGroup;
    }

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: string[]) => {};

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

    writeValue(value: Array<string>) {
        if (Assert.isNotNull(value)) {
            this.formArray.clear();
            value = Assert.isEmptyArray(value) ? [] : value;
            value.forEach((x: string) => this.addEmail(x));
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
        return !this.formArray || this.formArray.valid ? null : { invalidEmail: 'Some emails are invalid', value };
    }

    addEmail(value = ''): FormControl {
        const formControl = new FormControl(value, [Validators.required, Validators.email]);
        this.formArray.push(formControl);
        return formControl;
    }

    removeEmail(i: number): void {
        this.formArray.removeAt(i);
    }
}
