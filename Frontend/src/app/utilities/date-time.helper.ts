import {
    addMinutes,
    format,
    formatISO,
    isAfter,
    isValid,
    parse,
    parseISO,
    set,
    getYear,
    subYears,
    startOfYear,
    endOfYear,
    eachMonthOfInterval,
    startOfMonth,
    endOfMonth,
    addWeeks,
    addMonths,
    endOfDay,
    endOfWeek,
    startOfWeek,
} from 'date-fns';
import { Assert } from './assert';
import { Year } from '../models/types/calendar.type';

export class DateTimeHelper {
    private static today = new Date();
    private static lastWeekThisDay = addWeeks(new Date(), -1);
    private static lastMonthThisDay = addMonths(new Date(), -1);

    static presetRanges: { [key: string]: Date[] } = {
        'This Week': [startOfWeek(DateTimeHelper.today), endOfWeek(DateTimeHelper.today)],
        'Last Week': [startOfWeek(DateTimeHelper.lastWeekThisDay), endOfWeek(DateTimeHelper.lastWeekThisDay)],
        'This Month': [startOfMonth(DateTimeHelper.today), endOfMonth(DateTimeHelper.today)],
        'Last Month': [startOfMonth(DateTimeHelper.lastMonthThisDay), endOfMonth(DateTimeHelper.lastMonthThisDay)],
        'Last 3 Months': [startOfMonth(addMonths(DateTimeHelper.today, -3)), endOfMonth(addMonths(DateTimeHelper.today, -1))],
        'This Year': [startOfYear(DateTimeHelper.today), endOfDay(DateTimeHelper.today)],
    };

    static generateMinutesAfterNow(minutes: number): Date {
        return addMinutes(new Date(), minutes);
    }

    static hasTimeExpired(expiryTime: Date): boolean {
        return isAfter(new Date(), expiryTime);
    }

    static startOfDay(date: Date): Date {
        return set(date, { hours: 0, minutes: 0, seconds: 0, milliseconds: 0 });
    }

    static endOfDay(date: Date): Date {
        return set(date, { hours: 23, minutes: 59, seconds: 59, milliseconds: 999 });
    }

    static getYear(): string {
        return format(new Date(), 'yyyy');
    }

    static setDayDuration(dateRange: Date[]): Date[] {
        if (Assert.isNull(dateRange[0]) && Assert.isNull(dateRange[1])) {
            return [];
        }
        return [this.startOfDay(dateRange[0]), this.endOfDay(dateRange[1])];
    }

    static parseDateForNmi(value: any): string {
        try {
            const date = parse(`01 / ${value}`, 'dd / MM / yyyy', new Date());
            return format(date, 'MMyy');
        } catch {
            return 'MMyy';
        }
    }

    static formatDate(dateValue: Date | string, formatString = 'MM/dd/yyyy'): string {
        let date: Date;

        if (typeof dateValue === 'string') {
            date = new Date(dateValue);
        } else {
            date = dateValue;
        }

        if (!isValid(date)) {
            return '';
        }

        return format(date, formatString);
    }

    /**
     * Normalizes an Excel date to the correct local date, handling timezone issues
     * Simply extracts the date parts and creates a new date to avoid timezone issues
     * @param excelDate The date from Excel
     * @returns A Date object with the correct local date
     */
    static normalizeExcelDate(excelDate: Date): Date {
        if (!isValid(excelDate)) {
            return new Date();
        }

        // Get the date part as a string in YYYY-MM-DD format
        const datePart = excelDate.toISOString().split('T')[0];

        // Parse this string to create a new local date
        // This removes any timezone effects because we're only using the date portion
        return parseISO(datePart);
    }

    static formatDateFromNmi(value: any): string {
        try {
            const date = parse(`01${value}`, 'ddMMyyyy', new Date());
            return format(date, 'MM / yy');
        } catch {
            return 'MM / yy';
        }
    }

    static sanitizeDate(value: any, formatString: string): Date | null {
        try {
            const date = value instanceof Date ? value : parse(value, formatString, new Date());
            return date;
        } catch {
            return null;
        }
    }

    static sanitizeDateAsString(value: any, formatString: string): string | null {
        try {
            const date = parse(value, 'MM/dd/yyyy', new Date());
            return format(date, formatString);
        } catch {
            return null;
        }
    }

    static startOfDayUtc(value: Date): Date {
        return parseISO(format(value, 'yyyy-MM-dd') + 'T00:00:00.000Z');
    }

    static parseDate(value: string | Date): Date {
        if (value instanceof Date) {
            return value;
        }
        let date: Date = parseISO(value);
        if (isValid(date)) {
            return date;
        }
        const formats = ['yy-MM-dd', 'yyyy-MM-dd', 'MM/dd/yy', 'MM/dd/yyyy'];
        formats.every((format: string) => {
            date = parse(value, format, 0);
            if (isValid(date)) {
                return false;
            }
            return true;
        });
        if (isValid(date)) {
            return date;
        }
        return new Date();
    }

    static convertTimeStringFormat(timeString: string, sourceFormat: string, targetFormat: string): string {
        const date = parse(timeString, sourceFormat, new Date());
        return format(date, targetFormat);
    }

    static generateCalendar(): Year[] {
        const iterations = [1, 0];
        const currentDate = new Date();
        const years: Year[] = iterations.map(iteration => {
            const date = subYears(currentDate, iteration);
            const dateRange: Date[] = [startOfYear(date), endOfYear(date)];
            const yearOfDate = getYear(date);
            const months = eachMonthOfInterval({ start: dateRange[0], end: dateRange[1] });
            const year: Year = {
                name: yearOfDate.toString(),
                value: yearOfDate,
                startDate: dateRange[0],
                endDate: dateRange[1],
                months: months.map(m => ({
                    name: format(m, 'MMM'),
                    value: m.getMonth(),
                    startDate: startOfMonth(m),
                    endDate: endOfMonth(m),
                    minutes: [],
                    drills: [],
                })),
            };
            return year;
        });

        return years;
    }

    // ====== FORM FORMATTING METHODS ======

    /**
     * Format date for sending to server (ISO date format: YYYY-MM-DD)
     * @param date Date object from form
     * @returns ISO date string or null
     */
    static formatDateForServer(date: Date | null): string | null {
        if (!date || !isValid(date)) {
            return null;
        }
        return formatISO(date, { representation: 'date' });
    }

    /**
     * Format time for sending to server (HH:mm:ss format)
     * @param time Date object from nz-time-picker
     * @returns Time string or null
     */
    static formatTimeForServer(time: Date | null): string | null {
        if (!time || !isValid(time)) {
            return null;
        }
        return format(time, 'HH:mm:ss');
    }

    /**
     * Parse date from server for displaying in form (ISO string to Date)
     * @param dateString ISO date string from server
     * @returns Date object or null
     */
    static parseDateFromServer(dateString: string | Date | null): Date | null {
        if (!dateString) {
            return null;
        }

        try {
            if (dateString instanceof Date) {
                return isValid(dateString) ? dateString : null;
            }

            const parsedDate = parseISO(dateString);
            return isValid(parsedDate) ? parsedDate : null;
        } catch (error) {
            console.warn('Failed to parse date from server:', dateString, error);
            return null;
        }
    }

    /**
     * Parse time from server for displaying in nz-time-picker (HH:mm:ss to Date)
     * @param timeString Time string from server (HH:mm:ss format)
     * @returns Date object with today's date and server time, or null
     */
    static parseTimeFromServer(timeString: string | null): Date | null {
        if (!timeString) {
            return null;
        }

        try {
            // Parse time string like "14:30:00" and create a Date object with today's date
            const [hours, minutes, seconds] = timeString.split(':').map(Number);
            const date = new Date();
            date.setHours(hours, minutes, seconds || 0, 0);
            return date;
        } catch (error) {
            console.warn('Failed to parse time from server:', timeString, error);
            return null;
        }
    }

    /**
     * Get the user's timezone using Intl API
     * @returns User's timezone string or default if not determinable
     */
    static getUserTimezone(): string {
        try {
            return Intl.DateTimeFormat().resolvedOptions().timeZone;
        } catch (error) {
            return 'America/New_York'; // Default to EST if timezone cannot be determined
        }
    }
}
