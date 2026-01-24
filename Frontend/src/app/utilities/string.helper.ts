import { AsYouType } from 'libphonenumber-js';
import { PhoneType } from '../models/types/phone.type';
import { Assert } from './assert';

export class StringHelper {
    static titleCaseSpace(value: string): string {
        return value.replace(/([A-Z])/g, ' $1').trim();
    }

    static sentenceCase(value: string): string {
        return (value.match(/(^[a-z]*)|([A-Z][a-z]*)|(\d*)/g) || []).join(' ');
    }

    static upperFirst(value: string): string {
        return value.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
    }

    static lowerFirst(value: string): string {
        return value.replace(/([A-Z])/g, '$1').replace(/^./, str => str.toLowerCase());
    }

    static parsePhone(value: string): string {
        return new AsYouType('US').input(value);
    }

    static padZip(zip: string, fillString = '0'): string {
        return zip.padStart(5, fillString);
    }

    static formatTelephoneNumberAndExtension(value: PhoneType) {
        return value
            ? Assert.isNotEmptyString(StringHelper.onlyNumbers(value.extension))
                ? `${value.telephoneNumber} Ext. ${StringHelper.onlyNumbers(value.extension)}`
                : value.telephoneNumber
            : '';
    }

    static trimEmptyStringsFromArray(arr: string[]): string[] {
        // Find the index of the first non-empty string
        const start = arr.findIndex(value => value !== '');

        // Find the index of the last non-empty string
        const end = arr.length - 1 - [...arr].reverse().findIndex(value => value !== '');

        // If start is -1, it means all values are empty
        if (start === -1) {
            return [];
        }

        // Slice the array from the start to end index
        return arr.slice(start, end + 1);
    }

    static trim(value: string | null | undefined): string {
        return value?.trim() || '';
    }

    static onlyNumbers(value: string): string {
        return value ? value.replace(/\D/g, '') : '';
    }
}
