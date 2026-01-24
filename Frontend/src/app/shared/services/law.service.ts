import { Injectable } from '@angular/core';
import { Observable, ReplaySubject, filter, map, take, tap } from 'rxjs';
import { Select, Store } from '@ngxs/store';
import { CommonState, LoadLawsAction, UpdateLawAction } from './common.state';
import * as urls from '../../utilities/urls';
import { Law } from '../../models/law';
import { HttpClient } from '@angular/common/http';
import { plainToClass } from 'class-transformer';
import { IFilePathDto } from 'src/app/models/file';

@Injectable({
    providedIn: 'root',
})
export class LawService {
    private lawsSubject = new ReplaySubject<Law[]>(1);
    private hasLoaded = false;

    @Select(CommonState.laws) laws$!: Observable<Law[]>;

    constructor(
        private store: Store,
        private httpClient: HttpClient
    ) {
        this.laws$.subscribe(laws => {
            this.lawsSubject.next(laws);
            this.hasLoaded = true;
        });
        this.store.dispatch(new LoadLawsAction());
    }

    getAll(): Observable<Array<Law>> {
        return this.laws$;
    }

    save(law: Law): Observable<Law> {
        return this.httpClient.post<Law>(`${urls.SharedUrls.laws}`, law).pipe(
            map(data => plainToClass(Law, data)),
            tap((law: Law) => {
                this.store.dispatch(new UpdateLawAction(law));
            })
        );
    }

    deleteLawFile(lawId: number, data: { path: string }): Observable<Law> {
        return this.httpClient.post<Law>(`${urls.SharedUrls.deleteLawFile}/${lawId}`, data).pipe(
            map(data => plainToClass(Law, data)),
            tap((law: Law) => {
                this.store.dispatch(new UpdateLawAction(law));
            })
        );
    }

    getLawFile(filePath: IFilePathDto): Observable<IFilePathDto> {
        return this.httpClient.post<IFilePathDto>(`${urls.SharedUrls.getLawFile}`, filePath);
    }
}
