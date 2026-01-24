import { DateTimeHelper } from './date-time.helper';

describe('DateTimeHelper', () => {
    describe('normalizeExcelDate', () => {
        it('should normalize a UTC Excel date correctly', () => {
            // Create a date in UTC
            const excelDate = new Date('2025-08-13T00:00:00.000Z');

            const result = DateTimeHelper.normalizeExcelDate(excelDate);
            const formattedResult = DateTimeHelper.formatDate(result);

            // The normalized date should be 08/13/2025
            expect(formattedResult).toBe('08/13/2025');
        });

        it('should normalize a PST timezone date to correct UTC date', () => {
            // This is the type of date we might get from Excel in PST timezone
            // When Excel shows 8/13/2025, in PST it can appear as 8/12/2025 5:00 PM
            const excelDateInPST = new Date('2025-08-12T17:00:00-07:00');

            const result = DateTimeHelper.normalizeExcelDate(excelDateInPST);
            const formattedResult = DateTimeHelper.formatDate(result);

            // The normalized date should be 08/13/2025, not 08/12/2025
            expect(formattedResult).toBe('08/13/2025');
        });

        it('should normalize an IST timezone date to correct UTC date', () => {
            // This is the type of date we might get from Excel in IST timezone
            // 5:30 AM in IST on Aug 13 (midnight UTC of Aug 13)
            const excelDateInIST = new Date('2025-08-13T05:30:00+05:30');

            const result = DateTimeHelper.normalizeExcelDate(excelDateInIST);
            const formattedResult = DateTimeHelper.formatDate(result);

            // The normalized date should still be 08/13/2025
            expect(formattedResult).toBe('08/13/2025');
        });

        it('should handle invalid date input by returning current date', () => {
            const invalidDate = new Date('invalid-date');
            const result = DateTimeHelper.normalizeExcelDate(invalidDate);

            // Result should be a valid date
            expect(result instanceof Date).toBe(true);
            expect(isNaN(result.getTime())).toBe(false);
        });

        it('should handle cross-day boundary cases in PST timezone', () => {
            // Create a date at 11:59 PM in PST on Aug 12 (almost Aug 13)
            const almostNextDayPST = new Date('2025-08-12T23:59:00-07:00');

            const result = DateTimeHelper.normalizeExcelDate(almostNextDayPST);
            const formattedResult = DateTimeHelper.formatDate(result);

            // The normalized date should be 08/13/2025 because in UTC it's already Aug 13
            expect(formattedResult).toBe('08/13/2025');
        });
    });
});
