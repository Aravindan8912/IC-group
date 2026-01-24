import { ISearch } from '../utilities/nz-table.adapter';
import { Survey } from '../sva/sva.service';

export class SurveySearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Survey Name', schoolName: 'School Name', status: 'Status' };
    field: 'name' | 'schoolName' | 'status' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'pending' | 'in_progress' | 'completed' | 'all' = 'all';
    schoolId = '';
}

export { Survey } from '../sva/sva.service';

