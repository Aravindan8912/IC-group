import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../../shared/services/base.service';
import { Assert } from '../../utilities/assert';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import * as urls from '../../utilities/urls';
import { GuideSectionTemplate, GuideSectionTemplateSearch } from '../../models/guide-template';
import { Observable, map } from 'rxjs';

@Injectable()
export class GuideSectionTemplateService extends BaseCrudHttpService<GuideSectionTemplateSearch, GuideSectionTemplate> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.GuideUrls.guideSectionTemplate);
    }

    transformFn: (value: unknown) => GuideSectionTemplate = (value: unknown) => {
        return plainToClass(GuideSectionTemplate, value);
    };

    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<GuideSectionTemplateSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<GuideSectionTemplateSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (tableSearch.search.guideType !== undefined) {
            qb.setFilter({ field: 'guideType', operator: CondOperator.EQUALS, value: tableSearch.search.guideType });
        }
        if (Assert.isNotEmptyArray(tableSearch.search.editorTypes)) {
            qb.setFilter({ field: 'editorType', operator: CondOperator.IN, value: tableSearch.search.editorTypes });
        }
        return qb;
    };
}
