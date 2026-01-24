export enum SiteStatusReportCommunicationMethod {
    TwoWayRadio = '2-way radio',
    Radio = 'radio',
    Telephone = 'telephone',
    Messenger = 'messenger',
}

export interface SiteStatusReportPersonnelCategory {
    absent: number;
    injured: number;
    sentToHospitalMedical: number;
    dead: number;
    missing: number;
    releasedToParents: number;
    beingSupervised: number;
}

export interface SiteStatusReportPersonnelCategoryEntry {
    name: string;
    values: SiteStatusReportPersonnelCategory;
}

export type SiteStatusReportPersonnelStatus = SiteStatusReportPersonnelCategoryEntry[];

export type SiteStatusReportStructuralDamageType =
    | 'gas_leak'
    | 'water'
    | 'fire'
    | 'electrical'
    | 'communications'
    | 'heating_cooling'
    | 'other';

export interface SiteStatusReportStructuralDamage {
    checked: boolean;
    damageType: SiteStatusReportStructuralDamageType;
    customDamageType?: string;
    location: string;
}
