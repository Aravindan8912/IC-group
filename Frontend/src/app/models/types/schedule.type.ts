import { ValidationStatus, SelectStatus, ImportStatus } from './import.type';

export type ScheduleTemplateType = 'regular' | 'modified' | 'early-release' | 'custom';
export type Time = string; // Time in HH:mm format

export type Period = {
    name: string; // Name of the period
    times: Time[]; // Array of times corresponding to the named columns
};

export type ScheduleType = {
    columns: string[]; // Names for the time slots, same across all periods
    rows: Period[]; // Array of periods with their times
};

export type ExcelSchedule = {
    heading: { name: string; weekDays: string[] };
    scheduleData: string[][];
};

export type ExcelSchedules = {
    schedulePeriod: string;
    schedules: ExcelSchedule[];
};

export enum CalendarCategory {
    FirstDayForTeachers = 'first-day-for-teachers',
    LastDayForTeachers = 'last-day-for-teachers',
    FirstDayForStudents = 'first-day-for-students',
    LastDayForStudents = 'last-day-for-students',
    MinimumDays = 'minimum-days',
    ModifiedShortenedDays = 'modified-shortened-days',
    StaffProfessionalDevelopment = 'staff-professional-development',
    TestingDays = 'testing-days',
    Holidays = 'holidays',
    ThanksgivingRecess = 'thanksgiving-recess',
    WinterRecess = 'winter-recess',
    SpringRecess = 'spring-recess',
}

export type CalendarDate = {
    category: CalendarCategory;
    value: string;
};

export type ImportableCalenderDate = CalendarDate & {
    validationStatus: ValidationStatus;
    validationMessages: string[];
    selectStatus: SelectStatus;
    importStatus: ImportStatus | null;
};

export type AnnualCalendar = {
    calenderYear: string;
    dates: CalendarDate[];
};

export const convertStringToCalendarCategory = (value: string): CalendarCategory | undefined => {
    const enumKey = Object.keys(CalendarCategory).find(key => value.toLocaleLowerCase().startsWith(key.toLowerCase()));
    return enumKey ? CalendarCategory[enumKey as keyof typeof CalendarCategory] : undefined;
};

export const convertCalendarCategoryToString = (value: string): string | undefined => {
    const enumKey = Object.keys(CalendarCategory).find(key => CalendarCategory[key as keyof typeof CalendarCategory] === value);
    return enumKey || undefined;
};
