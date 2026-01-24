import { isDate } from 'date-fns';

export class Assert {
    static isNumber(value: string): boolean {
        return Assert.isNotNull(value) && isNaN(parseInt(value, 10)) === false;
    }

    static isZero(value: number): boolean {
        return value === 0;
    }

    static isPositiveNumber(value: number): boolean {
        return value > 0;
    }

    static isEmptyString(value: string): boolean {
        return value === undefined || value === null || value.length <= 0;
    }

    static isNotEmptyString(value: string): boolean {
        return Assert.isNotNull(value) && value.length > 0;
    }

    static isEmptyArray(array: any): boolean {
        return Assert.isNull(array) || (array instanceof Array && array.length <= 0);
    }

    static isNotEmptyArray(array: any): boolean {
        return Assert.isNotNull(array) && array instanceof Array && array.length > 0;
    }

    static isEmptyObject(object: any): boolean {
        return Assert.isNull(object) || Object.keys(object).length <= 0;
    }

    static isNotEmptyObject(object: any): boolean {
        return Assert.isNotNull(object) && Object.keys(object).length > 0;
    }

    static isNotNull(value: any): boolean {
        return value !== null && value !== undefined;
    }

    static isNull(value: any): boolean {
        return value === null || value === undefined;
    }

    static isDate(date: Date): boolean {
        return Assert.isNotNull(date) && isDate(date);
    }

    static isDateRange(dateRange: Date[]): boolean {
        return Assert.isNotEmptyArray(dateRange);
    }

    static isDateZero(date: Date): boolean {
        return date.getTime() === 0;
    }
}
