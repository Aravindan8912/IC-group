import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../../shared/services/base.service';
import { Assert } from '../../utilities/assert';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import * as urls from '../../utilities/urls';
import { Guide, GuideSearch } from '../../models/guide';
import { Observable, map } from 'rxjs';
import { GuideTypes } from 'src/app/models/types/guides.type';
import { GuideSectionTemplate, GuideTemplate } from 'src/app/models/guide-template';
import { IFilePathDto } from 'src/app/models/file';

@Injectable()
export class GuideService extends BaseCrudHttpService<GuideSearch, Guide> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.GuideUrls.base);
    }

    transformFn: (value: unknown) => Guide = (value: unknown) => {
        const guide = plainToClass(Guide, value);
        guide.sections.sort((a, b) => a.sectionId - b.sectionId);
        return guide;
    };
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<GuideSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<GuideSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.CONTAINS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        if (tableSearch.search.guideType) {
            qb.setFilter({ field: 'guideType', operator: CondOperator.EQUALS, value: tableSearch.search.guideType });
        }
        return qb;
    };

    createGuideByAccountAndType(accountId: number, guideType: GuideTypes): Observable<Guide> {
        return this.httpClient
            .get<Guide>(`${urls.GuideUrls.base}/account/${accountId}/type/${guideType}`)
            .pipe(map(data => this.transformFn(data)));
    }

    getGuideTemplate(guideType: GuideTypes): Observable<GuideTemplate[]> {
        return this.httpClient.get<GuideTemplate[]>(`${urls.GuideUrls.guideTemplate}/${guideType}`);
    }

    getGuideSectionTemplate(guideType: GuideTypes): Observable<GuideSectionTemplate[]> {
        return this.httpClient.get<GuideSectionTemplate[]>(`${urls.GuideUrls.guideSectionTemplate}/${guideType}`);
    }

    getGuideSectionTemplatesWithCustomizedNames(id: number, accountId: number): Observable<GuideSectionTemplate> {
        return this.httpClient
            .get<GuideSectionTemplate>(`${urls.GuideUrls.guideSectionTemplateWithCustomizedNames(id, accountId)}`)
            .pipe(map(data => plainToClass(GuideSectionTemplate, data)));
    }

    downloadPdf(id: number): Observable<Blob> {
        return this.httpClient.get(`${urls.GuideUrls.download}/${id}`, { responseType: 'blob' });
    }

    downloadAllPosters(id: number): Observable<Blob> {
        return this.httpClient.get(`${urls.GuideUrls.downloadAllPosters}/${id}`, { responseType: 'blob' });
    }

    deleteImage(filePath: IFilePathDto): Observable<boolean> {
        return this.httpClient.post<boolean>(`${urls.GuideUrls.deleteImage}`, filePath);
    }

    getImage(filePath: IFilePathDto): Observable<IFilePathDto> {
        return this.httpClient.post<IFilePathDto>(`${urls.GuideUrls.getImage}`, filePath);
    }
}
