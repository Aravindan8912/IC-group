import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { EmergencyNumber, EmergencyNumberSearch } from 'src/app/models/emergency-number';
import { Observable, map } from 'rxjs';

@Injectable()
export class EmergencyNumberService extends BaseCrudHttpService<EmergencyNumberSearch, EmergencyNumber> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.EmergencyNumberUrls.base);
    }

    transformFn: (value: unknown) => EmergencyNumber = (value: unknown) => plainToClass(EmergencyNumber, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<EmergencyNumberSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<EmergencyNumberSearch>
    ) => {
        if (Assert.isNotEmptyString(tableSearch.search.value)) {
            qb.setFilter({
                field: tableSearch.search.field,
                operator: tableSearch.search.isLetterSearch ? CondOperator.STARTS_LOW : CondOperator.STARTS_LOW,
                value: tableSearch.search.value.trim().toLowerCase(),
            });
        }
        if (Assert.isPositiveNumber(tableSearch.search.accountId)) {
            qb.setFilter({ field: 'accountId', operator: CondOperator.EQUALS, value: tableSearch.search.accountId });
        }
        return qb;
    };

    validate(accounts: EmergencyNumber[]): Observable<EmergencyNumber[]> {
        return this.httpClient
            .post<EmergencyNumber[]>(`${urls.EmergencyNumberUrls.base}/validate`, accounts)
            .pipe(map(validatedEmergencyNumbers => validatedEmergencyNumbers.map(vau => plainToClass(EmergencyNumber, vau))));
    }

    import(accounts: EmergencyNumber[]): Observable<EmergencyNumber[]> {
        return this.httpClient
            .post<EmergencyNumber[]>(`${urls.EmergencyNumberUrls.base}/import`, accounts)
            .pipe(map(importedEmergencyNumbers => importedEmergencyNumbers.map(iau => plainToClass(EmergencyNumber, iau))));
    }

    downloadPdf(id: number): Observable<Blob> {
        return this.httpClient.get(`${urls.EmergencyNumberUrls.base}/${id}/download`, { responseType: 'blob' });
    }
}
