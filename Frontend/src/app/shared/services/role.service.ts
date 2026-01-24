import { Injectable } from '@angular/core';
import { map, Observable, of } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import * as urls from '../../utilities/urls';
import { Role } from '../../models/role';
import { plainToClass } from 'class-transformer';

@Injectable({
    providedIn: 'root',
})
export class RoleService {
    private cache: Map<number, Role[]> = new Map<number, Role[]>();

    constructor(private httpClient: HttpClient) {}

    getAll(): Observable<Array<Role>> {
        return this.httpClient.get<Array<Role>>(`${urls.SharedUrls.roles}`).pipe(map(roles => roles.map(role => plainToClass(Role, role))));
    }
}
