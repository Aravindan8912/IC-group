import { ISearch } from '../utilities/nz-table.adapter';

export class Resource {
    id!: number;
    stateAbbr!: string;
    title!: string;
    description!: string;
    link: string | null = null;
}

export class ResourceSearch implements ISearch {
    fieldList: { [key: string]: string } = { title: 'Title' };
    field: 'title' | 'others' = 'title';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
}
