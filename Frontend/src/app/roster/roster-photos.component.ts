import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import * as urls from '../utilities/urls';
import { ActivatedRoute } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { UserPhotoService } from './user-photo.service';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { UserPhoto, UserPhotoSearch } from '../models/user-photo';
import { NzUploadFile, NzUploadXHRArgs } from 'ng-zorro-antd/upload';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { AccountUserSearch, AccountUser } from '../models/account-user';
import { RosterService } from './roster.service';
import { Assert } from '../utilities/assert';
import { plainToClass } from 'class-transformer';
import { UploadQueueStatus, UploadStatusType } from '../models/types/upload.type';
import { QueueUploadService } from '../shared/services/upload.service';
import { Subject, Subscription, takeUntil } from 'rxjs';

@Component({
    templateUrl: './roster-photos.component.html',
    providers: [QueueUploadService],
})
export class RosterPhotosComponent implements OnInit, OnDestroy {
    @ViewChild('tplLinkStaffRecord') tplLinkStaffRecord!: TemplateRef<object>;
    @ViewChild('tplUploadPhotos') tplUploadPhotos!: TemplateRef<object>;

    uploadUrl = `${urls.UserPhotosUrls.upload}`;
    tableSearch: NzTableSearch<UserPhotoSearch> = new NzTableSearch(new UserPhotoSearch(), 'name');
    tableData: NzTableData<UserPhoto> = new NzTableData();
    tableSearchAU: NzTableSearch<AccountUserSearch> = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
    tableDataAU: NzTableData<AccountUser> = new NzTableData<AccountUser>();
    selectedAU: AccountUser | null = null;
    accountId = 0;

    uploadedPhotos: UserPhoto[] = [];
    uploadStatus: UploadStatusType = 'not-started';
    fileList: NzUploadFile[] = [];
    progressMap: { [key: string]: number } = {};
    queueStatus: UploadQueueStatus = { active: 0, queued: 0, total: 0, completed: 0 };
    private destroy$ = new Subject<void>();
    private uploadModalRef: NzModalRef | null = null;

    compareAU = (a: AccountUser, b: AccountUser): boolean => {
        return Assert.isNotNull(a) && Assert.isNotNull(b) && a.accountId === b.accountId && a.userId === b.userId;
    };

    constructor(
        private activatedRoute: ActivatedRoute,
        private service: UserPhotoService,
        private rosterService: RosterService,
        private message: NzNotificationService,
        private modalService: NzModalService,
        private queueUploadService: QueueUploadService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.tableSearch.search.accountId = this.accountId;
        this.tableSearchAU.search.accountId = this.accountId;
        this.uploadUrl += `/${this.accountId}`;
    }

    ngOnInit() {
        this.refresh();
        this.rosterService.getAllAtOnce(this.tableSearchAU).subscribe((tableDataAU: NzTableData<AccountUser>) => {
            this.tableDataAU = tableDataAU;
        });

        // Subscribe to status updates
        this.queueUploadService
            .getUploadStatus()
            .pipe(takeUntil(this.destroy$))
            .subscribe(status => {
                this.uploadStatus = status;
                if (this.uploadModalRef) {
                    console.log(`nzOkDisabled: ${status !== 'completed'}`);
                    console.log(`nzCancelDisabled: ${status !== 'in-progress'}`);
                    this.uploadModalRef.updateConfig({
                        nzOkDisabled: this.isOkButtonDisabled(this.uploadStatus),
                        nzCancelDisabled: this.isCancelButtonDisabled(this.uploadStatus),
                    });
                }
                if (status === 'completed') {
                    this.handleUploadComplete();
                }
            });

        // Subscribe to progress updates
        this.queueUploadService
            .getUploadProgress()
            .pipe(takeUntil(this.destroy$))
            .subscribe(progress => {
                this.progressMap = progress;
            });

        // Update queue status periodically
        setInterval(() => {
            this.queueStatus = this.queueUploadService.getQueueStatus();
        }, 1000);
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.queueUploadService.destroy();
    }

    refresh(): void {
        this.service.getAllAtOnce(this.tableSearch).forEach((tableData: NzTableData<UserPhoto>) => {
            this.tableData = tableData;
        });
    }

    customUpload = (item: NzUploadXHRArgs): Subscription => {
        return this.queueUploadService.queueUpload(item);
    };

    getAlertType(status: UploadStatusType): 'success' | 'info' | 'warning' | 'error' {
        switch (status) {
            case 'completed':
                return 'success';
            case 'in-progress':
                return 'info';
            case 'cancelling':
                return 'warning';
            case 'cancelled':
                return 'error';
            default:
                return 'info';
        }
    }

    getStatusMessage(status: UploadStatusType): string {
        switch (status) {
            case 'not-started':
                return 'Ready to upload';
            case 'in-progress':
                return 'Uploading files...';
            case 'cancelling':
                return 'Cancelling uploads...';
            case 'completed':
                return 'All uploads completed';
            case 'cancelled':
                return 'Uploads cancelled';
            default:
                return '';
        }
    }

    getStatusDescription(status: { active: number; queued: number; total: number; completed: number }): string {
        if (status.total === 0) return '';
        return `${status.completed} of ${status.total} files completed. ${status.active} uploading, ${status.queued} queued.`;
    }

    getStatusColor(progress: number | undefined): string {
        if (progress === undefined) return 'default';
        if (progress === 100) return 'success';
        if (progress === 0) return 'default';
        return 'processing';
    }

    getFileStatus(progress: number | undefined): string {
        if (progress === undefined) return 'Queued';
        if (progress === 100) return 'Completed';
        if (progress === 0) return 'Waiting';
        return 'Uploading';
    }

    getProgressStatus(percent: number): 'active' | 'success' | 'exception' {
        if (percent === 100) return 'success';
        if (percent < 0) return 'exception';
        return 'active';
    }

    private handleUploadComplete() {
        // Process upload responses
        const uploadedResponses = this.queueUploadService.getUploadResponses();
        const plainUploadedPhotos = uploadedResponses.reduce((acc, curr) => acc.concat(curr.response), []);
        this.uploadedPhotos = plainUploadedPhotos.map(response => plainToClass(UserPhoto, response as object));
        this.refresh();
    }

    private isOkButtonDisabled(status: UploadStatusType): boolean {
        return status !== 'completed';
    }

    private isCancelButtonDisabled(status: UploadStatusType): boolean {
        return status !== 'in-progress';
    }

    uploadPhoto(): void {
        this.uploadStatus = 'not-started';
        this.uploadedPhotos = [];
        this.fileList = [];
        this.progressMap = {};
        this.queueStatus = { active: 0, queued: 0, total: 0, completed: 0 };
        this.queueUploadService.initialize(this.uploadUrl);

        if (this.uploadModalRef) {
            this.uploadModalRef.destroy();
        }

        this.uploadModalRef = this.modalService.create({
            nzContent: this.tplUploadPhotos,
            nzWidth: '800px',
            nzOkDisabled: this.isOkButtonDisabled(this.uploadStatus),
            nzCancelDisabled: this.isCancelButtonDisabled(this.uploadStatus),
            nzOnOk: () => {
                this.refresh();
                return true;
            },
            nzOnCancel: async () => {
                // Only execute cancel if status is in-progress
                if (this.uploadStatus === 'in-progress') {
                    await this.queueUploadService.cancelAllUploads();
                    this.refresh();
                }
                return true;
            },
        });
    }

    autoLinkRecords(): void {
        this.service.autoLinkUserPhotos(this.accountId).subscribe(() => {
            this.message.success(`Successfully updated all staff records`, '', { nzKey: 'key' });
            this.refresh();
        });
    }

    linkRecord(userPhoto: UserPhoto): void {
        this.selectedAU = userPhoto.accountUser;
        this.modalService.create({
            nzContent: this.tplLinkStaffRecord,
            nzOnOk: () => {
                if (!this.selectedAU) {
                    this.message.error(`Please select a staff to link`, '', { nzKey: 'key' });
                    return false;
                }
                userPhoto.userId = this.selectedAU?.userId;
                userPhoto.accountId = this.selectedAU?.accountId;
                userPhoto.accountUser = this.selectedAU;
                userPhoto.name = this.selectedAU?.user.name;
                this.service.update(userPhoto.id, userPhoto).subscribe((userPhotoU: UserPhoto) => {
                    userPhoto = userPhotoU;
                    this.message.success(`Successfully updated link to staff record`, '', { nzKey: 'key' });
                });
                return true;
            },
        });
    }

    deletePhoto(userPhoto: UserPhoto): void {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the photo?',
            nzOnOk: () => {
                this.service.delete(userPhoto.id).subscribe(() => {
                    this.refresh();
                });
            },
        });
    }
}
