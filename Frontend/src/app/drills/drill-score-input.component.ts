import { Component, Input, forwardRef, OnInit } from '@angular/core';
import { ControlValueAccessor, FormBuilder, FormGroup, NG_VALUE_ACCESSOR, Validators } from '@angular/forms';
import { DrillScore } from '../models/types/drill-score.type';

@Component({
    selector: 'app-drill-score-input',
    templateUrl: './drill-score-input.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: forwardRef(() => DrillScoreInputComponent),
            multi: true,
        },
    ],
})
export class DrillScoreInputComponent implements ControlValueAccessor, OnInit {
    @Input() disabled = false;

    scoreForm!: FormGroup;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars, @typescript-eslint/no-empty-function
    private onChange = (value: DrillScore | null) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    private onTouched = () => {};

    constructor(private fb: FormBuilder) {}

    ngOnInit(): void {
        this.scoreForm = this.fb.group({
            generalPreparedness: this.fb.group({
                score: [0, [Validators.required, Validators.min(0)]],
                outOf: [0, [Validators.required, Validators.min(0)]],
            }),
            generalResponse: this.fb.group({
                score: [0, [Validators.required, Validators.min(0)]],
                outOf: [0, [Validators.required, Validators.min(0)]],
            }),
            specificResponse: this.fb.group({
                score: [0, [Validators.required, Validators.min(0)]],
                outOf: [0, [Validators.required, Validators.min(0)]],
            }),
            additionalScenario1: this.fb.group({
                score: [0, [Validators.required, Validators.min(0)]],
                outOf: [0, [Validators.required, Validators.min(0)]],
            }),
            additionalScenario2: this.fb.group({
                score: [0, [Validators.required, Validators.min(0)]],
                outOf: [0, [Validators.required, Validators.min(0)]],
            }),
            additionalScenario3: this.fb.group({
                score: [0, [Validators.required, Validators.min(0)]],
                outOf: [0, [Validators.required, Validators.min(0)]],
            }),
            totalScore: this.fb.group({
                score: [0, [Validators.required, Validators.min(0)]],
                outOf: [0, [Validators.required, Validators.min(0)]],
            }),
        });

        // Subscribe to form changes
        this.scoreForm.valueChanges.subscribe(() => {
            this.validateScoreValues();
            this.calculateTotalScore();
            this.onTouched();
            this.onChange(this.getValue());
        });

        // Calculate initial total score
        this.calculateTotalScore();
    }

    validateScoreValues(): void {
        if (!this.scoreForm) return;

        const sections = [
            'generalPreparedness',
            'generalResponse',
            'specificResponse',
            'additionalScenario1',
            'additionalScenario2',
            'additionalScenario3',
            'totalScore',
        ];

        sections.forEach(section => {
            const sectionForm = this.scoreForm.get(section);
            if (sectionForm) {
                const scoreControl = sectionForm.get('score');
                const outOfControl = sectionForm.get('outOf');

                if (scoreControl && outOfControl) {
                    const score = Number(scoreControl.value) || 0;
                    const outOf = Number(outOfControl.value) || 0;

                    // Ensure score is not negative
                    if (score < 0) {
                        scoreControl.setValue(0, { emitEvent: false });
                    }

                    // Ensure outOf is at least 0
                    if (outOf < 0) {
                        outOfControl.setValue(0, { emitEvent: false });
                    }
                }
            }
        });
    }

    calculateTotalScore(): void {
        if (!this.scoreForm) return;

        const scoreSections = [
            'generalPreparedness',
            'generalResponse',
            'specificResponse',
            'additionalScenario1',
            'additionalScenario2',
            'additionalScenario3',
        ];

        let totalScore = 0;
        let totalOutOf = 0;

        // Sum up all section scores and their outOf values
        scoreSections.forEach(section => {
            const sectionForm = this.scoreForm.get(section);
            if (sectionForm) {
                const scoreControl = sectionForm.get('score');
                const outOfControl = sectionForm.get('outOf');

                if (scoreControl && outOfControl) {
                    const score = Number(scoreControl.value) || 0;
                    const outOf = Number(outOfControl.value) || 0;

                    totalScore += score;
                    totalOutOf += outOf;
                }
            }
        });

        // Update the total score section without triggering form change events
        const totalScoreForm = this.scoreForm.get('totalScore');
        if (totalScoreForm) {
            totalScoreForm.patchValue(
                {
                    score: totalScore.toFixed(2),
                    outOf: totalOutOf.toFixed(2),
                },
                { emitEvent: false }
            );
        }
    }

    getValue(): DrillScore | null {
        if (!this.scoreForm) {
            return null;
        }

        const formValue = this.scoreForm.value;

        return {
            generalPreparedness: formValue.generalPreparedness,
            generalResponse: formValue.generalResponse,
            specificResponse: formValue.specificResponse,
            additionalScenario1: formValue.additionalScenario1,
            additionalScenario2: formValue.additionalScenario2,
            additionalScenario3: formValue.additionalScenario3,
            totalScore: formValue.totalScore,
        };
    }

    getTotalScore(): number {
        return this.scoreForm?.get('totalScore')?.get('score')?.value || 0;
    }

    onKeyPress(event: KeyboardEvent): boolean {
        // Allow: backspace, delete, tab, escape, enter
        if (
            [8, 9, 27, 13, 46].indexOf(event.keyCode) !== -1 ||
            // Allow: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
            (event.keyCode === 65 && event.ctrlKey === true) ||
            (event.keyCode === 67 && event.ctrlKey === true) ||
            (event.keyCode === 86 && event.ctrlKey === true) ||
            (event.keyCode === 88 && event.ctrlKey === true)
        ) {
            return true;
        }
        // Ensure that it is a number and stop the keypress
        if ((event.shiftKey || event.keyCode < 48 || event.keyCode > 57) && (event.keyCode < 96 || event.keyCode > 105)) {
            event.preventDefault();
            return false;
        }
        return true;
    }

    onDecimalKeyPress(event: KeyboardEvent): boolean {
        const char = event.key;
        const input = event.target as HTMLInputElement;

        // Allow control keys
        if (event.ctrlKey || event.metaKey) {
            return true;
        }

        // Allow navigation keys
        if (['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(char)) {
            return true;
        }

        // Allow decimal point if not already present
        if (char === '.') {
            if (input.value.indexOf('.') !== -1) {
                event.preventDefault();
                return false;
            }
            return true;
        }

        // Only allow digits
        if (!/[0-9]/.test(char)) {
            event.preventDefault();
            return false;
        }

        return true;
    }

    onDecimalInput(event: any): void {
        const input = event.target as HTMLInputElement;
        // Allow numbers and decimal point
        let decimalValue = input.value.replace(/[^0-9.]/g, '');

        // Ensure only one decimal point
        const parts = decimalValue.split('.');
        if (parts.length > 2) {
            decimalValue = parts[0] + '.' + parts.slice(1).join('');
        }

        // Get the form control info
        const formControlName = input.getAttribute('formcontrolname');
        const parentElement = input.closest('[formgroupname]');
        const groupName = parentElement?.getAttribute('formgroupname');

        if (decimalValue && formControlName && groupName) {
            let parsedValue = parseFloat(decimalValue);

            // Ensure value is not less than 0
            if (parsedValue < 0) {
                parsedValue = 0;
                decimalValue = '0';
            }

            // For outOf fields, ensure they're at least 0
            if (formControlName === 'outOf' && parsedValue < 0) {
                parsedValue = 0;
                decimalValue = '0';
            }
        }

        if (input.value !== decimalValue) {
            input.value = decimalValue;
            // Update the form control value
            const formControl = this.getFormControlFromInput(input);
            if (formControl) {
                formControl.setValue(decimalValue ? parseFloat(decimalValue) : 0);
            }
        }
    }

    private getFormControlFromInput(input: HTMLInputElement): any {
        // Find the form control based on the input's formControlName
        const formControlName = input.getAttribute('formcontrolname');
        if (!formControlName) return null;

        // Check if this is a nested form group (score or outOf)
        const parentElement = input.closest('[formgroupname]');
        if (parentElement) {
            const groupName = parentElement.getAttribute('formgroupname');
            if (groupName) {
                return this.scoreForm?.get([groupName, formControlName]);
            }
        }

        // For direct form controls like totalScore
        return this.scoreForm?.get(formControlName);
    }

    // ControlValueAccessor implementation
    writeValue(value: DrillScore | null): void {
        if (value && this.scoreForm) {
            this.scoreForm.patchValue(
                {
                    generalPreparedness: value.generalPreparedness || { score: 0, outOf: 0 },
                    generalResponse: value.generalResponse || { score: 0, outOf: 0 },
                    specificResponse: value.specificResponse || { score: 0, outOf: 0 },
                    additionalScenario1: value.additionalScenario1 || { score: 0, outOf: 0 },
                    additionalScenario2: value.additionalScenario2 || { score: 0, outOf: 0 },
                    additionalScenario3: value.additionalScenario3 || { score: 0, outOf: 0 },
                    totalScore: value.totalScore || { score: 0, outOf: 0 },
                },
                { emitEvent: false }
            );
            // Recalculate total score after setting values
            this.calculateTotalScore();
        }
    }

    registerOnChange(fn: (value: DrillScore | null) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.disabled = isDisabled;
        if (this.scoreForm) {
            if (isDisabled) {
                this.scoreForm.disable();
            } else {
                this.scoreForm.enable();
            }
        }
    }
}
