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
    selector: 'app-text-array',
    templateUrl: './text-array.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: TextArrayComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: TextArrayComponent,
            multi: true,
        },
    ],
})
export class TextArrayComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @Input() gridCols = 4;
    @Input() required = false;
    formArray!: FormArray;

    private emptyFormArray = new Array<AbstractControl>();
    private formArrayS!: Subscription;

    get textArrayForm(): FormGroup {
        return this.formArray as unknown as FormGroup;
    }

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: string[]) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    ngOnInit(): void {
        this.formArray = new FormArray(this.emptyFormArray);
        this.formArrayS = this.formArray.valueChanges.subscribe(values => {
            this.onChange(values.map((v: { value: string }) => v.value));
        });
    }

    ngOnDestroy(): void {
        this.formArrayS.unsubscribe();
    }

    writeValue(value: Array<string>) {
        if (Assert.isNotNull(value)) {
            this.formArray.clear();
            value = Assert.isEmptyArray(value) ? [''] : value;
            value.forEach((x: string) => this.addText(x));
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
        return !this.formArray || this.formArray.valid ? null : { invalidTextArray: 'Some values are invalid', value };
    }

    addText(value = ''): AbstractControl {
        const textForm = new FormGroup({
            value: new FormControl(value, this.required ? [Validators.required] : []),
        });

        textForm.setValue({ value });

        this.formArray.push(textForm);
        return textForm;
    }

    removeText(i: number): void {
        this.formArray.removeAt(i);
    }
}
