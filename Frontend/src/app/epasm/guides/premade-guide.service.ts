import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../../shared/services/base.service';
import { Assert } from '../../utilities/assert';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import * as urls from '../../utilities/urls';
import { Observable } from 'rxjs';
import { PremadeGuide, PremadeGuideSearch } from 'src/app/models/premade-guide';
import { IFilePathDto } from 'src/app/models/file';

@Injectable()
export class PremadeGuideService extends BaseCrudHttpService<PremadeGuideSearch, PremadeGuide> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.PremadeGuideUrls.base);
    }

    transformFn: (value: unknown) => PremadeGuide = (value: unknown) => {
        const guide = plainToClass(PremadeGuide, value);
        return guide;
    };

    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<PremadeGuideSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<PremadeGuideSearch>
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

    downloadPdf(fileDto: IFilePathDto): Observable<IFilePathDto> {
        return this.httpClient.post<IFilePathDto>(`${urls.PremadeGuideUrls.downloadFile}`, fileDto);
    }

    deletePdf(fileDto: IFilePathDto): Observable<void> {
        return this.httpClient.post<void>(`${urls.PremadeGuideUrls.deleteFile}`, fileDto);
    }
}
