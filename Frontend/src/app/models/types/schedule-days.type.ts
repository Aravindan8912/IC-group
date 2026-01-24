export enum Weekday {
    None = 0,
    Monday = 1 << 0, // 1
    Tuesday = 1 << 1, // 2
    Wednesday = 1 << 2, // 4
    Thursday = 1 << 3, // 8
    Friday = 1 << 4, // 16
    Saturday = 1 << 5, // 32
    Sunday = 1 << 6, // 64
    All = Monday | Tuesday | Wednesday | Thursday | Friday | Saturday | Sunday, // 127
    WorkingDays = Monday | Tuesday | Wednesday | Thursday | Friday, // 31
}

export type ScheduleDaysMaskType = number;

export const addDay = (schedule: ScheduleDaysMaskType, day: Weekday): ScheduleDaysMaskType => {
    return schedule | day;
};

export const isDayInSchedule = (schedule: ScheduleDaysMaskType, day: Weekday): boolean => {
    return (schedule & day) !== 0;
};

export const removeDay = (schedule: ScheduleDaysMaskType, day: Weekday): ScheduleDaysMaskType => {
    return schedule & ~day;
};
