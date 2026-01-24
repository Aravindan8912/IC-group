import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs/internal/Observable';
import { catchError, filter, take, switchMap } from 'rxjs/operators';
import { throwError, BehaviorSubject } from 'rxjs';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AuthService } from '../auth/auth.service';
import * as urls from './urls';
import { AuthUser } from '../models/auth-user';
import { SessionExpiredError } from './errors';
import { Assert } from './assert';
import { environment } from 'src/environments/environment';

@Injectable()
export class GlobalHttpInterceptorService implements HttpInterceptor {
    private refreshTokenInProgress = false;

    // Refresh Token Subject tracks the current token, or is null if no token is currently
    // available (e.g. refresh pending).
    private refreshTokenSubject: BehaviorSubject<any> = new BehaviorSubject<any>(null);

    constructor(
        private notification: NzNotificationService,
        private authService: AuthService
    ) {}

    intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        return next.handle(this.addAuthenticationToken(request)).pipe(
            catchError(error => {
                // We don't want to refresh token for some requests like login or refresh token itself
                // So we verify url and we throw an error if it's the case
                if (request.url.includes(urls.AuthUrls.refreshTokens) || request.url.includes(urls.AuthUrls.login)) {
                    // We do another check to see if refresh token failed
                    // In this case we want to logout user and to redirect it to login page

                    this.refreshTokenInProgress = false;
                    if (request.url.includes(urls.AuthUrls.refreshTokens)) {
                        this.authService.logout();
                        return this.handleError(new SessionExpiredError(), this.notification);
                    }

                    return this.handleError(error, this.notification);
                }

                if (error.status !== 401) {
                    return this.handleError(error, this.notification);
                }

                if (this.refreshTokenInProgress) {
                    // If refreshTokenInProgress is true, we will wait until refreshTokenSubject has a non-null value
                    // – which means the new token is ready and we can retry the request again
                    return this.refreshTokenSubject.pipe(
                        filter(result => result !== null),
                        take(1),
                        switchMap(() => next.handle(this.addAuthenticationToken(request))),
                        catchError((err: any) => {
                            // Only logout if this is the original request that initiated the token refresh
                            // Waiting requests should not trigger logout as token refresh might have succeeded
                            if (!this.refreshTokenInProgress) {
                                this.authService.logout();
                            }
                            return this.handleError(err, this.notification);
                        })
                    );
                } else {
                    this.refreshTokenInProgress = true;

                    // Set the refreshTokenSubject to null so that subsequent API calls will wait until the new token has been retrieved
                    this.refreshTokenSubject.next(null);

                    // Call auth.refreshAccessToken(this is an Observable that will be returned)
                    // return this.authService
                    return this.authService.refreshTokens().pipe(
                        switchMap((authUser: AuthUser) => {
                            // When the call to refreshToken completes we reset the refreshTokenInProgress to false
                            // for the next time the token needs to be refreshed
                            this.refreshTokenInProgress = false;
                            this.refreshTokenSubject.next(authUser.authToken);

                            return next.handle(this.addAuthenticationToken(request));
                        }),
                        catchError((err: any) => {
                            this.refreshTokenInProgress = false;
                            this.refreshTokenSubject.next(null);
                            this.authService.logout();
                            return this.handleError(err, this.notification);
                        })
                    );
                }
            })
        );
    }

    private handleError(error: any, notification: NzNotificationService): Observable<never> {
        if (error.error && error.error instanceof ErrorEvent) {
            // A client-side or network error occurred. Handle it accordingly.
            notification.error('Error', 'An error occurred:' + error.error.message);
        } else if (error instanceof SessionExpiredError) {
            notification.error('Error', error.message);
        } else if (error instanceof HttpErrorResponse) {
            this.handleHttpErrorResponse(error, notification);
        }
        return throwError(() => error.error);
    }

    private handleHttpErrorResponse(error: HttpErrorResponse, notification: NzNotificationService): void {
        switch (error.status) {
            case 401:
                notification.error('Error', 'Invalid email or password');
                break;
            case 400:
                if (Assert.isNotEmptyArray(error.error.message)) {
                    notification.error(error.error.error, 'Problem with the data entered');
                } else {
                    notification.error(error.error.error, error.error.message);
                }
                break;
            case 404:
                notification.error(error.error.error, error.error.message);
                break;
            case 413:
                notification.error('Error', 'File is too large to upload');
                break;
            case 409:
                throw error.error;
            default:
                notification.error('Error', 'An error occurred:' + error.message);
        }
    }

    private addAuthenticationToken(request: any): any {
        if (
            request.url.includes(urls.AuthUrls.refreshTokens) ||
            request.url.includes(urls.AuthUrls.login) ||
            request.url.startsWith(environment.s3Url)
        ) {
            return request;
        }

        const authToken: string | null = this.authService.getAuthToken();
        let newHeaders = request.headers;
        if (authToken) {
            // If we have a token, we append it to our new headers
            newHeaders = newHeaders.append('Authorization', `Bearer ${authToken}`);
        }
        // Finally we have to clone our request with our new headers
        // This is required because HttpRequests are immutable
        return request.clone({ headers: newHeaders });
    }
}
