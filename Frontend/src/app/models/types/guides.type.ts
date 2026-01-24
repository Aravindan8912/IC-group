import { SafeHtml } from '@angular/platform-browser';
import { Assert } from 'src/app/utilities/assert';

export enum GuideTypes {
    SchoolEmergencyReferenceGuide = 1,
    EmergencyMapAndProceduresPoster = 2,
    ParentEmergencyProceduresBrochure = 3,
}

export enum EditorTypes {
    CoverPage = 1,
    ContentPage = 2,
    MapPage = 3,
    EmergencyNumbersPage = 4,
    EmergencySignals = 5,
    SertChart = 6,
    EmergencyMapPosterPage = 7,
    EmergencyMapContentPage = 8,
    ParentEmergencyCoverPage = 9,
    ParentEmergencyContentPage = 10,
}

export type GuideSectionConfiguration = {
    length?: number;
};

export type GuideConfigurationSection = {
    id: number;
    defaultGuideSectionTemplateId: number;
    color: string;
    swappable: boolean;
    allowedTemplateIds?: number[];
};

export const defaultGuideSectionConfiguration: GuideConfigurationSection = {
    id: 0,
    defaultGuideSectionTemplateId: 0,
    color: '#EAEAEA',
    swappable: false,
    allowedTemplateIds: undefined,
};

export type GuideConfiguration = {
    sections: [GuideConfigurationSection];
};

export type ContentSection = {
    title: string;
    content: string;
    safeContent?: SafeHtml;
};

export type CoverFrontSection = {
    isCustomTitle: boolean;
    name: string;
    title: string;
    subTitle: string;
    emblem: string;
    textColor: string;
    backgroundColor: string;
};

export interface ContentPage {
    front: ContentSection;
    back: ContentSection;
}

export interface CoverPage {
    front: CoverFrontSection;
    back: ContentSection;
}

export interface EmergencyMapContentPage extends ContentSection {
    icon: string;
}

export interface EmergencyMapPosterPage {
    title: string;
    emblem: string;
    mapId: number | null;
}

export interface ParentEmergencyContentPage extends ContentSection {
    image: string;
}

export interface ParentEmergencyCoverPage {
    title: string;
    emblem: string;
    image: string;
    name: string;
    address: string;
    color1: string;
    color2: string;
}

export const getCoverTitle = (data: CoverFrontSection): string => {
    return data.isCustomTitle === true ? (Assert.isEmptyString(data.title) ? data.name : data.title) : data.name;
};
