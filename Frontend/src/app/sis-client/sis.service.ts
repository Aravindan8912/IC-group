import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { SISDetail, SISDetailCreate, SISDetailUpdate } from '../models/sis-detail';
import * as urls from '../utilities/urls';

@Injectable()
export class SISService {
    constructor(private http: HttpClient) {}

    /**
     * Get SIS details by parent account ID (client ID)
     */
    getSisDetailsByParentAccountId(parentAccountId: number): Observable<SISDetail[]> {
        return this.http.get<SISDetail[]>(`${urls.SISUrls.base}?parentAccountId=${parentAccountId}`);
    }

    /**
     * Get SIS detail for a specific account (school)
     */
    getSisDetailForAccount(accountId: number): Observable<SISDetail> {
        return this.http.get<SISDetail>(`${urls.SISUrls.base}?accountId=${accountId}`);
    }

    /**
     * Create SIS details for accounts
     */
    create(data: SISDetailCreate): Observable<SISDetail[]> {
        return this.http.post<SISDetail[]>(urls.SISUrls.base, data);
    }

    /**
     * Update SIS detail by ID
     */
    update(sisDetailsId: number, data: SISDetailUpdate): Observable<SISDetail> {
        return this.http.patch<SISDetail>(`${urls.SISUrls.base}/${sisDetailsId}`, data);
    }
}



