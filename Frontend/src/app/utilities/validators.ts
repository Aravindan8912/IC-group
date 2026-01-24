import { AbstractControl, ValidatorFn, ValidationErrors } from '@angular/forms';
import { isValidPhoneNumber } from 'libphonenumber-js';
import { Constant } from './constants';
import { Assert } from './assert';
import { isBefore, sub } from 'date-fns';

export class CustomValidators {
    static fullNameValidator(control: AbstractControl) {
        if (Assert.isEmptyString(control.value) || control.value.match(Constant.nameRegex)) {
            return null;
        } else {
            return { invalidFullName: true };
        }
    }

    static formatValidator(regEx: RegExp) {
        return (control: AbstractControl): { [key: string]: boolean } | null => {
            if (Assert.isEmptyString(control.value) || control.value.match(regEx)) {
                return null;
            } else {
                return { invalidFormat: true };
            }
        };
    }

    static emailValidator(control: AbstractControl) {
        if (Assert.isEmptyString(control.value) || control.value.match(Constant.emailRegex)) {
            return null;
        } else {
            return { invalidEmail: true };
        }
    }

    static zipCodeValidator(control: AbstractControl) {
        if (Assert.isEmptyString(control.value) || control.value.match(Constant.zipCode)) {
            return null;
        } else {
            return { invalidZipCode: true };
        }
    }

    static passwordValidator(control: AbstractControl): ValidationErrors | null {
        if (Assert.isEmptyString(control.value) || control.value.match(Constant.passwordRegex)) {
            return null;
        } else {
            return { invalidPassword: true };
        }
    }

    static phoneNumberValidator(control: AbstractControl): ValidationErrors | null {
        if (Assert.isEmptyString(control.value) || isValidPhoneNumber(control.value, 'US')) {
            return null;
        } else {
            return { invalidPhoneNumber: true };
        }
    }

    static is16YearsOrOver(control: AbstractControl) {
        if (Assert.isEmptyString(control.value) || isBefore(control.value, sub(new Date(), { years: 16 }))) {
            return null;
        } else {
            return { invalidDob: true };
        }
    }

    static isDateAfter(date: Date): ValidatorFn {
        return (control: AbstractControl): { [key: string]: boolean } | null => {
            if (Assert.isEmptyString(control.value) || isBefore(control.value, date)) {
                return null;
            } else {
                return { dateAfter: true };
            }
        };
    }

    static webDomainNameValidator(control: AbstractControl) {
        if (Assert.isEmptyString(control.value) || control.value.match(Constant.webDomainName)) {
            return null;
        } else {
            return { invalidWebDomainName: true };
        }
    }

    static compareValidator(controlToCompare: string): ValidatorFn {
        return (control: AbstractControl): { [key: string]: boolean } | null => {
            const value = control.value || '';
            const compareValue = (control.parent && control.parent.value[controlToCompare]) || '';
            return compareValue === value ? null : { invalidCompare: true };
        };
    }

    static compareDateValidator(controlToCompare: string, type: string): ValidatorFn {
        return (control: AbstractControl): { [key: string]: boolean } | null => {
            const value = control.value;
            let responseValue: any;
            const compareValue = control.parent && control.parent.value[controlToCompare];
            if (compareValue !== null && value !== null) {
                if (type === 'd_s') {
                    responseValue = { dueScheduleCompare: true };
                } else if (type === 'c_d') {
                    responseValue = { completedDueCompare: true };
                } else if (type === 'c_s') {
                    responseValue = { completedScheduleCompare: true };
                }
                return new Date(compareValue) < new Date(value) ? null : responseValue;
            } else {
                return null;
            }
        };
    }

    static minArraySizeValidator(minSizeOfArray: number): ValidatorFn {
        return (control: AbstractControl): { [key: string]: boolean } | null => {
            const value = control.value;
            return Assert.isNotEmptyArray(value) ? null : { invalidArraySize: true };
        };
    }

    static fileValidator(control: AbstractControl) {
        if (Assert.isNotEmptyString(control.value)) {
            return null;
        } else {
            return { invalidFile: true };
        }
    }
}
