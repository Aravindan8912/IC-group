import { Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { IncidentCharacteristicsContact } from '../models/types/incident-characteristics.type';

@Component({
    selector: 'app-incident-characteristics-contact',
    templateUrl: './incident-characteristics-contact.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => IncidentCharacteristicsContactComponent),
            multi: true,
        },
    ],
})
export class IncidentCharacteristicsContactComponent implements ControlValueAccessor {
    @Input() canCreateUpdateForms = false;
    value: IncidentCharacteristicsContact[] = [];

    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-function
    private onChange = (value: IncidentCharacteristicsContact[]) => {};
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    private onTouched = () => {};

    addContact(): void {
        const newContact: IncidentCharacteristicsContact = {
            areaAtRisk: '',
            contactName: '',
            phoneNumber: '',
        };

        this.value.push(newContact);
        this.onValueChange();
    }

    removeContact(index: number): void {
        this.value.splice(index, 1);
        this.onValueChange();
    }

    onValueChange(): void {
        this.onChange([...this.value]);
        this.onTouched();
    }

    writeValue(value: IncidentCharacteristicsContact[]): void {
        if (!value || value.length === 0) {
            this.value = this.createDefaultEntries();
        } else {
            this.value = [...value];
        }
    }

    private createDefaultEntries(): IncidentCharacteristicsContact[] {
        return [
            {
                areaAtRisk: '',
                contactName: '',
                phoneNumber: '',
            },
        ];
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
    }
}
