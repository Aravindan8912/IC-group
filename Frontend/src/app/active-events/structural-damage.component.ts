import { Component, forwardRef, Input } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SiteStatusReportStructuralDamage, SiteStatusReportStructuralDamageType } from '../models/types/site-status-report.type';

@Component({
    selector: 'app-structural-damage',
    templateUrl: './structural-damage.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => StructuralDamageComponent),
            multi: true,
        },
    ],
})
export class StructuralDamageComponent implements ControlValueAccessor {
    @Input() canCreateUpdateForms = false;
    value: SiteStatusReportStructuralDamage[] = [];
    predefinedTypes: { damageType: SiteStatusReportStructuralDamageType; label: string }[] = [
        { damageType: 'gas_leak', label: 'Gas Leak' },
        { damageType: 'water', label: 'Water' },
        { damageType: 'fire', label: 'Fire' },
        { damageType: 'electrical', label: 'Electrical' },
        { damageType: 'communications', label: 'Communications' },
        { damageType: 'heating_cooling', label: 'Heating/Cooling' },
    ];

    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-function
    private onChange = (value: SiteStatusReportStructuralDamage[]) => {};
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    private onTouched = () => {};

    get predefinedEntries(): SiteStatusReportStructuralDamage[] {
        return this.value.filter(item => item.damageType !== 'other');
    }

    get otherEntries(): SiteStatusReportStructuralDamage[] {
        return this.value.filter(item => item.damageType === 'other');
    }

    addOtherType(): void {
        const newOtherType: SiteStatusReportStructuralDamage = {
            checked: false,
            damageType: 'other',
            customDamageType: '',
            location: '',
        };

        this.value.push(newOtherType);
        this.onValueChange();
    }

    removeOtherType(index: number): void {
        const otherEntries = this.otherEntries;
        const itemToRemove = otherEntries[index];
        const actualIndex = this.value.indexOf(itemToRemove);

        if (actualIndex > -1) {
            this.value.splice(actualIndex, 1);
            this.onValueChange();
        }
    }

    getDisplayLabel(damage: SiteStatusReportStructuralDamage): string {
        if (damage.damageType === 'other') {
            return damage.customDamageType || '';
        }

        const predefined = this.predefinedTypes.find(type => type.damageType === damage.damageType);
        return predefined ? predefined.label : '';
    }

    onValueChange(): void {
        this.onChange([...this.value]);
        this.onTouched();
    }

    writeValue(value: SiteStatusReportStructuralDamage[]): void {
        if (!value || value.length === 0) {
            this.value = this.createDefaultEntries();
        } else {
            this.value = value;
        }
    }

    private createDefaultEntries(): SiteStatusReportStructuralDamage[] {
        // Create predefined types
        const predefinedEntries = this.predefinedTypes.map(type => ({
            checked: false,
            damageType: type.damageType,
            location: '',
        }));

        // Create two default "Other" entries
        const otherEntries = [
            {
                checked: false,
                damageType: 'other' as SiteStatusReportStructuralDamageType,
                customDamageType: '',
                location: '',
            },
            {
                checked: false,
                damageType: 'other' as SiteStatusReportStructuralDamageType,
                customDamageType: '',
                location: '',
            },
        ];

        return [...predefinedEntries, ...otherEntries];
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
