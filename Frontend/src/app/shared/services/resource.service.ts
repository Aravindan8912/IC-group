import { Injectable } from '@angular/core';
import { Observable, ReplaySubject, filter, map, take, tap } from 'rxjs';
import { Select, Store } from '@ngxs/store';
import { CommonState, LoadResourcesAction, UpdateResourceAction } from './common.state';
import * as urls from '../../utilities/urls';
import { Resource } from '../../models/resource';
import { HttpClient } from '@angular/common/http';
import { plainToClass } from 'class-transformer';

@Injectable({
    providedIn: 'root',
})
export class ResourceService {
    private resourcesSubject = new ReplaySubject<Resource[]>(1);
    private hasLoaded = false;

    @Select(CommonState.resources) resources$!: Observable<Resource[]>;

    constructor(
        private store: Store,
        private httpClient: HttpClient
    ) {
        this.resources$.subscribe(resources => {
            this.resourcesSubject.next(resources);
            this.hasLoaded = true;
        });
        this.store.dispatch(new LoadResourcesAction());
    }

    getAll(): Observable<Array<Resource>> {
        return this.resources$;
    }

    save(resource: Resource): Observable<Resource> {
        return this.httpClient.post<Resource>(`${urls.SharedUrls.resources}`, resource).pipe(
            map(data => plainToClass(Resource, data)),
            tap((resource: Resource) => {
                this.store.dispatch(new UpdateResourceAction(resource));
            })
        );
    }
}
