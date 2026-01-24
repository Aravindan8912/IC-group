import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import * as urls from '../utilities/urls';
import { GuestEventInfo, JoinAsGuestDto, GuestJoinResponse } from '../models/dto/guest-participant.dto';

@Injectable()
export class GuestService {
    constructor(private httpClient: HttpClient) {}

    getEventByJoinCode(joinCode: string): Observable<GuestEventInfo> {
        return this.httpClient.get<GuestEventInfo>(urls.GuestUrls.getEventByJoinCode(joinCode));
    }

    joinAsGuest(joinCode: string, data: JoinAsGuestDto): Observable<GuestJoinResponse> {
        return this.httpClient.post<GuestJoinResponse>(urls.GuestUrls.joinAsGuest(joinCode), data);
    }
}
