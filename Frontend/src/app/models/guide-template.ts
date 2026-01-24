import { EditorTypes, GuideConfiguration, GuideSectionConfiguration, GuideTypes } from './types/guides.type';
import { ISearch } from '../utilities/nz-table.adapter';

export class GuideTemplate {
    id = 0;
    name = '';
    guideType = GuideTypes.SchoolEmergencyReferenceGuide;
    configuration: GuideConfiguration = { sections: [{ id: 0, defaultGuideSectionTemplateId: 0, color: '#FFFFFF', swappable: false }] };
}

export class GuideSectionTemplate {
    id = 0;
    name = '';
    guideType = GuideTypes.SchoolEmergencyReferenceGuide;
    editorType = EditorTypes.ContentPage;
    configuration: GuideSectionConfiguration = {};
    data!: never;
}

export class GuideTemplateSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'all';
    guideType?: GuideTypes;
}

export class GuideSectionTemplateSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name' };
    field: 'name' | 'none' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'all';
    guideType?: GuideTypes;
    editorTypes: EditorTypes[] = [];
}
