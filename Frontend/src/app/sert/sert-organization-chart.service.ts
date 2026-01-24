import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { SertOrganizationChart, SertOrganizationChartSearch } from 'src/app/models/sert-organization-chart';
import { Observable, map } from 'rxjs';

@Injectable()
export class SertOrganizationChartService extends BaseCrudHttpService<SertOrganizationChartSearch, SertOrganizationChart> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.SertOrganizationChartUrls.base);
    }

    transformFn: (value: unknown) => SertOrganizationChart = (value: unknown) => plainToClass(SertOrganizationChart, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<SertOrganizationChartSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<SertOrganizationChartSearch>
    ) => {
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        if (Assert.isNotNull(tableSearch.search.contextId)) {
            qb.setFilter({ field: 'contextId', operator: CondOperator.EQUALS, value: tableSearch.search.contextId });
        }
        return qb;
    };

    /**
     * Auto-generates the Sert Organization Chart based on the provided ID.
     * @param id The ID of the Sert Organization Chart to auto-generate.
     * This method retrieves the Sert Organization Chart by its ID and checks if the Sert Master List is set up.
     * If not, it throws a NotFoundException.
     *
     * @throws NotFoundException if the Sert Organization Chart or Sert Master List is not found.
     * @returns
     */
    autoGenerateChart(id: number): Observable<SertOrganizationChart> {
        return this.httpClient
            .put<SertOrganizationChart>(`${urls.SertOrganizationChartUrls.base}/auto-generate-chart/${id}`, {})
            .pipe(map(data => this.transformFn(data)));
    }

    /**
     * Downloads the PDF for the Sert Organization Chart.
     * @param id The ID of the Sert Organization Chart to download.
     * @returns An Observable that emits a Blob containing the PDF data.
     */
    downloadPdf(id: number, showActiveOnly = false): Observable<Blob> {
        return this.httpClient.get(`${urls.SertOrganizationChartUrls.base}/download/${id}/${showActiveOnly}`, {
            responseType: 'blob',
        });
    }
}
