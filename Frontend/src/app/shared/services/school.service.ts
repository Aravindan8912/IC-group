import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Account } from '../../models/account';

interface AccountSchoolsResponse {
    schools: Account[];
    count: number;
}

@Injectable({ providedIn: 'root' })
export class SchoolService {
    private readonly accountUrl = `${environment.baseUrl}/account`;
    private readonly schoolsCache = new Map<number, Observable<AccountSchoolsResponse>>();

    constructor(private readonly http: HttpClient) {}

    getSchools(accountId: number, options?: { forceRefresh?: boolean }): Observable<AccountSchoolsResponse> {
        if (!Number.isFinite(accountId) || accountId <= 0) {
            throw new Error('A valid accountId is required to load schools.');
        }

        if (options?.forceRefresh) {
            this.schoolsCache.delete(accountId);
        }

        if (!this.schoolsCache.has(accountId)) {
            const request$ = this.http
                .get<AccountSchoolsResponse>(`${this.accountUrl}/${accountId}/get-all-schools`)
                .pipe(shareReplay({ bufferSize: 1, refCount: false }));

            this.schoolsCache.set(accountId, request$);
        }

        return this.schoolsCache.get(accountId)!;
    }

    getSchoolCount(accountId: number, options?: { forceRefresh?: boolean }): Observable<number> {
        return this.getSchools(accountId, options).pipe(map(response => response.count ?? 0));
    }

    invalidateAccount(accountId: number | null | undefined): void {
        const parsedId = typeof accountId === 'number' ? accountId : Number(accountId ?? 0);
        if (Number.isFinite(parsedId) && parsedId > 0) {
            this.schoolsCache.delete(parsedId);
        }
    }
}

