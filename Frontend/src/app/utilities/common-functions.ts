import { FormGroup, FormArray } from '@angular/forms';
import { Assert } from './assert';
import { StringHelper } from './string.helper';

export class CommonFunctions {
    static markFormGroupAsDirty(formGroup: FormGroup): void {
        for (const i in formGroup.controls) {
            if (!formGroup.controls[i]) {
                continue;
            } else if (formGroup.controls[i] instanceof FormGroup) {
                CommonFunctions.markFormGroupAsDirty(formGroup.controls[i] as FormGroup);
            } else if (formGroup.controls[i] instanceof FormArray) {
                CommonFunctions.markFromGroupArrayAsDirty(formGroup.controls[i] as FormArray);
            } else {
                formGroup.controls[i].markAsDirty();
                formGroup.controls[i].updateValueAndValidity();
                // if (formGroup.controls[i].valid === false) {
                //     console.log(`${i}: ${JSON.stringify(formGroup.controls[i].errors)}`);
                // }
            }
        }
    }

    static markFromGroupArrayAsDirty(formArray: FormArray): void {
        for (const j in formArray.controls) {
            if (!formArray.controls[j]) {
                continue;
            } else if (formArray.controls[j] instanceof FormGroup) {
                CommonFunctions.markFormGroupAsDirty(formArray.controls[j] as FormGroup);
            } else if (formArray.controls[j] instanceof FormArray) {
                CommonFunctions.markFromGroupArrayAsDirty(formArray.controls[j] as FormArray);
            } else {
                formArray.controls[j].markAsDirty();
                formArray.controls[j].updateValueAndValidity();
                // if (formArray.controls[j].valid === false) {
                //     console.log(`${j}: ${JSON.stringify(formArray.controls[j].errors)}`);
                // }
            }
        }
    }

    static setFormError(error: any, formGroup: FormGroup<any>) {
        if (!Assert.isNotEmptyArray(error.message)) {
            return;
        }
        const errors: string[] = error.message;
        CommonFunctions.setFormErrorInControls(errors, formGroup, '');
    }

    private static setFormErrorInControls(errors: string[], formGroup: FormGroup, formGroupName = ''): void {
        Object.keys(formGroup.controls).forEach(name => {
            if (formGroup.controls[name] instanceof FormGroup) {
                CommonFunctions.setFormErrorInControls(errors, formGroup.controls[name] as FormGroup, `${formGroupName}${name}.`);
                return;
            }
            const fieldErrors = errors
                .filter(error => error.startsWith(`${formGroupName}${name}`))
                .map(error => {
                    const obj = { serverError: `${StringHelper.upperFirst(name)} ${error.replace(`${formGroupName}${name}`, '').trim()}` };
                    return obj;
                });
            if (Assert.isNotEmptyArray(fieldErrors)) {
                formGroup.controls[name].markAsDirty();
                formGroup.controls[name].updateValueAndValidity({ onlySelf: true });
                formGroup.controls[name].setErrors(fieldErrors[0]);
            }
        });
    }
}
