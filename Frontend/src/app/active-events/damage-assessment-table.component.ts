import { Component, Input, OnDestroy, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, FormBuilder, FormArray, FormGroup, FormControl } from '@angular/forms';
import { DamageCategory, DamageLevel, DamageAssessmentItem } from '../models/types/damage-assessment-report.type';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-damage-assessment-table',
    templateUrl: './damage-assessment-table.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => DamageAssessmentTableComponent),
            multi: true,
        },
    ],
})
export class DamageAssessmentTableComponent implements ControlValueAccessor, OnDestroy {
    @Input() disabled = false;
    @Input() canCreateUpdateForms = false;

    formArray: FormArray;
    DamageCategories = DamageCategory;

    // All damage categories in a flat list
    damageCategories = [
        { category: DamageCategory.Electrical, label: 'Electrical' },
        { category: DamageCategory.NaturalGasLinesAndWaterHeaterBoiler, label: 'Natural Gas Lines and Water Heater/Boiler' },
        { category: DamageCategory.Water, label: 'Water' },
        { category: DamageCategory.Sewer, label: 'Sewer' },
        { category: DamageCategory.Phone, label: 'Phone' },
        { category: DamageCategory.CustodialChemicals, label: 'Custodial chemicals' },
        { category: DamageCategory.LabChemicals, label: 'Lab chemicals' },
        { category: DamageCategory.Asbestos, label: 'Asbestos' },
        { category: DamageCategory.Lead, label: 'Lead' },
        { category: DamageCategory.SinkHoles, label: 'Sink Holes' },
        { category: DamageCategory.ConstructionAreas, label: 'Construction Areas' },
        { category: DamageCategory.DamagedBldgMatl, label: 'Damaged Bldg Matl' },
        { category: DamageCategory.BrokenGlass, label: 'Broken Glass' },
        { category: DamageCategory.Other, label: 'Other' },
    ];

    damageLevels = [
        { value: DamageLevel.NoDamage, label: 'No Damage' },
        { value: DamageLevel.SlightDamage, label: 'Slight Damage' },
        { value: DamageLevel.SevereDamage, label: 'Severe Damage' },
        { value: DamageLevel.HazardousCondition, label: 'Hazardous Condition' },
    ];

    private subscriptions: Subscription[] = [];

    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-function
    private onChange = (value: DamageAssessmentItem[]) => {};
    // eslint-disable-next-line @typescript-eslint/no-empty-function
    private onTouched = () => {};

    constructor(private fb: FormBuilder) {
        this.formArray = this.createFormArray([]);
        this.setupValueChangesSubscription();
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(sub => sub.unsubscribe());
    }

    private createFormArray(existingAssessments: DamageAssessmentItem[]): FormArray {
        const formArray = this.fb.array<FormGroup>([]);

        existingAssessments.forEach(existing => {
            const categoryInfo = this.damageCategories.find(c => c.category === existing.category);
            const assessmentGroup = this.fb.group({
                category: [categoryInfo?.category || null],
                damageLevel: [existing?.damageLevel || null],
                locationNote: [existing?.locationNote || ''],
            });
            if (this.canCreateUpdateForms) {
                assessmentGroup.enable();
            } else {
                assessmentGroup.disable();
            }
            formArray.push(assessmentGroup);
        });

        return formArray;
    }

    private setupValueChangesSubscription(): void {
        const valueS = this.formArray.valueChanges.subscribe(value => {
            this.onChange(value);
            this.onTouched();
        });
        this.subscriptions.push(valueS);
    }

    getFormGroupAtIndex(index: number): FormGroup {
        return this.formArray.at(index) as FormGroup;
    }

    getFormControl(index: number, controlName: string): FormControl {
        return this.getFormGroupAtIndex(index).get(controlName) as FormControl;
    }

    getCategoryLabel(index: number): string {
        const formGroup = this.getFormGroupAtIndex(index);
        const category = formGroup.get('category')?.value;
        const categoryInfo = this.damageCategories.find(c => c.category === category);
        return categoryInfo ? categoryInfo.label : '';
    }

    getRadioGroupName(index: number): string {
        const formGroup = this.getFormGroupAtIndex(index);
        const category = formGroup.get('category')?.value;
        return `damageLevel_${category}_${index}`;
    }

    getRadioId(categoryIndex: number, levelIndex: number): string {
        const formGroup = this.getFormGroupAtIndex(categoryIndex);
        const category = formGroup.get('category')?.value;
        const level = this.damageLevels[levelIndex].value;
        return `${category}_${level}_${categoryIndex}`;
    }

    addOtherDamageAssessment(): void {
        const otherCategory = this.damageCategories.find(c => c.category === DamageCategory.Other);
        if (otherCategory) {
            const assessmentGroup = this.fb.group({
                category: [otherCategory.category],
                damageLevel: [null],
                locationNote: [''],
            });
            if (this.canCreateUpdateForms) {
                assessmentGroup.enable();
            } else {
                assessmentGroup.disable();
            }
            this.formArray.push(assessmentGroup);
        }
    }

    removeOtherDamageAssessment(index: number): void {
        if (this.formArray.length > 1) {
            this.formArray.removeAt(index);
        }
    }

    // ControlValueAccessor implementation
    writeValue(value: DamageAssessmentItem[]): void {
        if (value) {
            this.addMissingCategories(value);
            this.formArray = this.createFormArray(value);
            this.setupValueChangesSubscription();
        }
    }

    registerOnChange(fn: (value: DamageAssessmentItem[]) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabled = isDisabled;
        if (isDisabled) {
            this.formArray.disable();
        } else {
            this.formArray.enable();
        }
    }

    private addMissingCategories(existingAssessments: DamageAssessmentItem[]): void {
        const existingCategories = new Set(existingAssessments.map(a => a.category));
        this.damageCategories.forEach(categoryInfo => {
            if (!existingCategories.has(categoryInfo.category)) {
                existingAssessments.push({
                    category: categoryInfo.category,
                    damageLevel: null,
                    locationNote: '',
                });
            }
        });

        //sort by category order defined in DamageCategory enum
        existingAssessments.sort((a, b) => {
            return Object.values(DamageCategory).indexOf(a.category) - Object.values(DamageCategory).indexOf(b.category);
        });
    }
}
