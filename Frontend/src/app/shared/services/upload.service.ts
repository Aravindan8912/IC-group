/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable, OnDestroy } from '@angular/core';
import { NzUploadFile, NzUploadXHRArgs } from 'ng-zorro-antd/upload';
import { BehaviorSubject, Observable, Subject, Subscription } from 'rxjs';
import { concatMap, mergeMap, takeUntil, catchError } from 'rxjs/operators';
import { HttpClient, HttpEvent, HttpEventType } from '@angular/common/http';
import { UploadQueueStatus, UploadStatusType } from 'src/app/models/types/upload.type';

interface UploadResponse {
    file: NzUploadFile;
    response: any;
}

@Injectable()
export class QueueUploadService implements OnDestroy {
    private maxConcurrentUploads = 2;
    private uploadUrl = '';
    private activeUploads = 0;
    private totalFiles = 0;
    private completedFiles = 0;
    private fieldName = 'photos';

    private queuedFiles: NzUploadXHRArgs[] = [];
    private uploadResponses: UploadResponse[] = [];

    private uploadQueue$ = new Subject<NzUploadXHRArgs>();
    private destroy$ = new Subject<void>();
    private uploadProgress = new BehaviorSubject<{ [key: string]: number }>({});
    private uploadStatus = new BehaviorSubject<UploadStatusType>('not-started');
    private queueSubscription: Subscription;

    constructor(private http: HttpClient) {
        // Initialize queue subscription
        this.queueSubscription = this.uploadQueue$
            .pipe(
                mergeMap(item => this.uploadFile(item), this.maxConcurrentUploads),
                takeUntil(this.destroy$)
            )
            .subscribe();
    }

    initialize(uploadUrl: string, fieldName: string | null = null): void {
        this.uploadUrl = uploadUrl;
        this.activeUploads = 0;
        this.totalFiles = 0;
        this.completedFiles = 0;
        this.fieldName = fieldName || 'photos';

        this.queuedFiles = [];
        this.uploadResponses = [];

        this.uploadProgress.next({});
        this.updateOverallStatus('not-started');
    }

    private updateOverallStatus(status: UploadStatusType) {
        console.log('Overall status:', status);
        this.uploadStatus.next(status);
    }

    private uploadFile(item: NzUploadXHRArgs): Observable<any> {
        const formData = new FormData();
        const file = item.file as any;
        formData.append(this.fieldName, file);

        const progress = this.uploadProgress.value;
        progress[item.file.uid] = 0;
        this.uploadProgress.next(progress);

        const upload$ = this.http
            .post(this.uploadUrl, formData, {
                reportProgress: true,
                observe: 'events',
            })
            .pipe(
                concatMap((event: HttpEvent<any>) => {
                    if (event.type === HttpEventType.UploadProgress && event.total) {
                        const percent = Math.round((100 * event.loaded) / event.total);
                        const progress = this.uploadProgress.value;
                        progress[item.file.uid] = percent;
                        this.uploadProgress.next(progress);

                        if (item.onProgress) {
                            item.onProgress({ percent }, item.file);
                        }
                    }
                    if (event.type === HttpEventType.Response) {
                        this.completedFiles++;
                        this.uploadResponses.push({
                            file: item.file,
                            response: event.body,
                        });

                        if (item.onSuccess) {
                            item.onSuccess(event.body, item.file, event);
                        }

                        this.processNextInQueue();

                        if (this.completedFiles === this.totalFiles) {
                            this.updateOverallStatus('completed');
                        }
                    }
                    return [];
                }),
                catchError(error => {
                    console.error('Upload failed for file:', item.file.name, error);
                    this.completedFiles++;

                    const progress = this.uploadProgress.value;
                    progress[item.file.uid] = -1;
                    this.uploadProgress.next(progress);

                    if (item.onError) {
                        item.onError(error, item.file);
                    }

                    this.processNextInQueue();

                    if (this.completedFiles === this.totalFiles) {
                        this.updateOverallStatus('completed');
                    }

                    return [];
                })
            );

        return upload$;
    }

    queueUpload(item: NzUploadXHRArgs): Subscription {
        if (!this.uploadUrl) {
            throw new Error('Upload service not initialized. Call initialize() first.');
        }

        if (this.totalFiles === 0) {
            this.updateOverallStatus('in-progress');
        }

        this.totalFiles++;

        if (this.activeUploads < this.maxConcurrentUploads) {
            this.activeUploads++;
            this.uploadQueue$.next(item);
            return new Subscription();
        } else {
            this.queuedFiles.push(item);
            return new Subscription();
        }
    }

    cancelAllUploads(): Promise<void> {
        return new Promise<void>(resolve => {
            this.updateOverallStatus('cancelling');

            this.queuedFiles.forEach(item => {
                if (item.onError) {
                    item.onError(new Error('Upload cancelled'), item.file);
                }
            });
            this.queuedFiles = [];

            this.activeUploads = 0;
            this.totalFiles = 0;
            this.completedFiles = 0;
            this.uploadProgress.next({});

            this.updateOverallStatus('cancelled');
            resolve();
        });
    }

    private processNextInQueue(): void {
        this.activeUploads--;
        if (this.queuedFiles.length > 0 && this.activeUploads < this.maxConcurrentUploads) {
            const nextItem = this.queuedFiles.shift();
            if (nextItem) {
                this.activeUploads++;
                this.uploadQueue$.next(nextItem);
            }
        }
    }

    getUploadStatus(): Observable<UploadStatusType> {
        return this.uploadStatus.asObservable();
    }

    getUploadProgress(): Observable<{ [key: string]: number }> {
        return this.uploadProgress.asObservable();
    }

    getUploadResponses(): UploadResponse[] {
        return [...this.uploadResponses];
    }

    getQueueStatus(): UploadQueueStatus {
        return {
            active: this.activeUploads,
            queued: this.queuedFiles.length,
            total: this.totalFiles,
            completed: this.completedFiles,
        };
    }

    ngOnDestroy(): void {
        this.destroy();
    }

    destroy(): void {
        this.cancelAllUploads();
        if (this.queueSubscription) {
            this.queueSubscription.unsubscribe();
        }
        this.destroy$.next();
        this.destroy$.complete();
        this.uploadQueue$.complete();
        this.uploadProgress.complete();
        this.uploadStatus.complete();
        this.uploadResponses = [];
    }
}
