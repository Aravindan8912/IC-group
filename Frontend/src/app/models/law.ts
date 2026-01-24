import { ISearch } from '../utilities/nz-table.adapter';

export class Law {
    id!: number;
    stateAbbr!: string;
    title!: string;
    description!: string;
    isFile = true;
    file: string | null = null;
    link: string | null = null;
}

export class LawSearch implements ISearch {
    fieldList: { [key: string]: string } = { title: 'Title' };
    field: 'title' | 'others' = 'title';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
}
