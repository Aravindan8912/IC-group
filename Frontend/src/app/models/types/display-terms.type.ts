export type DisplayTerms = {
    SERT: { shortForm: string; longForm: string };
};

export type SertDisplayTerms = {
    shortForm: string;
    longForm: string;
};

export const defaultDisplayTerms: DisplayTerms = {
    SERT: {
        longForm: 'School Emergency Response Team',
        shortForm: 'SERT',
    },
};
