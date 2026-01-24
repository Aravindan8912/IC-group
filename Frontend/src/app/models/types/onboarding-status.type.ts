export enum OnboardingStatusEnum {
    Pending = 'Pending',
    InProgress = 'In Progress',
    Completed = 'Completed',
}

export type OnboardingStatus = {
    status: OnboardingStatusEnum;
    schoolInfo: boolean;
    schoolPhotos: boolean;
    staff: boolean;
    staffPhotos: boolean;
    schedules: boolean;
    emergencyNumbers: boolean;
    signals: boolean;
    roles: boolean;
    sert: boolean;
    maps: boolean;
    locations: boolean;
    plans: boolean;
};

export type OnboardingStatusKey = Exclude<keyof OnboardingStatus, 'status'>;

// Function to create a default onboarding status
export const createDefaultOnboardingStatus = (): OnboardingStatus => {
    return {
        status: OnboardingStatusEnum.Pending, // Default status
        schoolInfo: false,
        schoolPhotos: false,
        staff: false,
        staffPhotos: false,
        schedules: false,
        emergencyNumbers: false,
        signals: false,
        roles: false,
        sert: false,
        maps: false,
        locations: false,
        plans: false,
    };
};

// Usage
export const defaultOnboardingStatus = createDefaultOnboardingStatus();
