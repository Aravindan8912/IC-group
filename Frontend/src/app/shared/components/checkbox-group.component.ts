import { Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface CheckboxOption {
    value: string;
    label: string;
    checked: boolean;
}

@Component({
    selector: 'app-checkbox-group',
    templateUrl: './checkbox-group.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => CheckboxGroupComponent),
            multi: true,
        },
    ],
})
export class CheckboxGroupComponent implements ControlValueAccessor {
    @Input() options: CheckboxOption[] = [];
    disabled = false;

    value: string[] = [];

    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-function
    private onChange = (value: string[]) => {};
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    private onTouched = () => {};

    onValueChange(): void {
        const selectedValues = this.options.filter(option => option.checked).map(option => option.value);
        this.value = selectedValues;
        this.onChange(selectedValues);
        this.onTouched();
    }

    writeValue(value: string[]): void {
        this.value = value || [];
        this.options.forEach(option => {
            option.checked = this.value.includes(option.value);
        });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    registerOnChange(fn: any): void {
        this.onChange = fn;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    registerOnTouched(fn: any): void {
        this.onTouched = fn;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    setDisabledState(isDisabled: boolean): void {
        // Handle disabled state if needed
        this.disabled = isDisabled;
    }
}
