import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CondOperator, RequestQueryBuilder } from '@dataui/crud-request';
import { plainToClass } from 'class-transformer';
import { BaseCrudHttpService } from '../shared/services/base.service';
import { Assert } from '../utilities/assert';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import * as urls from '../utilities/urls';
import { Map, MapSearch } from 'src/app/models/map';
import { IFilePathDto } from '../models/file';
import { Observable } from 'rxjs';

@Injectable()
export class MapService extends BaseCrudHttpService<MapSearch, Map> {
    constructor(private httpClient: HttpClient) {
        super(httpClient, urls.MapUrls.base);
    }

    transformFn: (value: unknown) => Map = (value: unknown) => plainToClass(Map, value);
    getQueryBuilderFn: (qb: RequestQueryBuilder, search: NzTableSearch<MapSearch>) => RequestQueryBuilder = (
        qb: RequestQueryBuilder,
        tableSearch: NzTableSearch<MapSearch>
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
        if (Assert.isPositiveNumber(tableSearch.search.mapTypeId)) {
            qb.setFilter({ field: 'mapTypeId', operator: CondOperator.EQUALS, value: tableSearch.search.mapTypeId });
        }
        return qb;
    };

    deleteMapFile(filePath: IFilePathDto): Observable<boolean> {
        return this.httpClient.post<boolean>(`${urls.MapUrls.deleteMap}`, filePath);
    }

    getMapFile(filePath: IFilePathDto): Observable<IFilePathDto> {
        return this.httpClient.post<IFilePathDto>(`${urls.MapUrls.getMap}`, filePath);
    }

    getMapFileBlob(filePath: IFilePathDto): Observable<Blob> {
        return this.httpClient.post(`${urls.MapUrls.getMapBlob}`, filePath, {
            responseType: 'blob',
        });
    }

    updateMapTypes(updatedMapTypes: { id: number; mapTypeId: number }[]) {
        return this.httpClient.post<boolean>(`${urls.MapUrls.updateMapTypes}`, updatedMapTypes);
    }
}
