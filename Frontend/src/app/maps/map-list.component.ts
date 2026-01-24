import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { NzUploadFile, NzUploadXHRArgs } from 'ng-zorro-antd/upload';
import { Subject, Subscription, takeUntil, forkJoin } from 'rxjs';
import { plainToClass } from 'class-transformer';
import { MapFormComponent } from './map-form.component';
import { Map, MapModalData, MapSearch, MapType } from '../models/map';
import { ActivatedRoute } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { INzTableSearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { MapService } from './map.service';
import { MapTypeService } from '../shared/services/map-type.service';
import { Messages } from '../utilities/message';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Store } from '@ngxs/store';
import { Assert } from '../utilities/assert';
import { AddSearchState } from '../shared/states/search.state';
import { SaveAsHelper } from '../utilities/save-as.helper';
import * as urls from '../utilities/urls';
import { IFilePathDto } from '../models/file';
import { FileHelper } from '../utilities/file.helper';
import { AuthService } from '../auth/auth.service';
import { UploadStatusType, UploadQueueStatus } from '../models/types/upload.type';
import { QueueUploadService } from '../shared/services/upload.service';
import { GoogleMapsService } from '../shared/services/google-maps.service';

@Component({
    templateUrl: './map-list.component.html',
    providers: [QueueUploadService],
})
export class MapsListComponent implements OnInit, OnDestroy {
    @ViewChild('tplUploadMaps') tplUploadMaps!: TemplateRef<object>;

    private static SEARCH_STATE_KEY = 'MapList';
    tableSearch!: NzTableSearch<MapSearch>;
    tableData: NzTableData<Map> = new NzTableData<Map>();
    mapTypes: MapType[] = [];
    groupedMaps: { [key: number]: Map[] } = {};
    presetRanges = DateTimeHelper.presetRanges;
    accountId!: number;

    uploadUrl = `${urls.MapUrls.uploadMapAndSave}`;
    uploadedMaps: Map[] = [];
    uploadStatus: UploadStatusType = 'not-started';
    fileList: NzUploadFile[] = [];
    progressMap: { [key: string]: number } = {};
    queueStatus: UploadQueueStatus = { active: 0, queued: 0, total: 0, completed: 0 };
    private destroy$ = new Subject<void>();
    private uploadModalRef: NzModalRef | null = null;

    get canAddMap(): boolean {
        return true;
    }

    constructor(
        private store: Store,
        private authService: AuthService,
        private activatedRoute: ActivatedRoute,
        private service: MapService,
        private mapTypeService: MapTypeService,
        private modalService: NzModalService,
        private message: NzNotificationService,
        private queueUploadService: QueueUploadService,
        private googleMapService: GoogleMapsService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.uploadUrl += `/${this.accountId}`;
        const tableSearchFromState = this.store.selectSnapshot<INzTableSearch | object>(state => {
            return state.searches.storedSearches[MapsListComponent.SEARCH_STATE_KEY] || {};
        });
        this.tableSearch = new NzTableSearch<MapSearch>(new MapSearch(), 'name');
        if (Assert.isNotEmptyObject(tableSearchFromState)) {
            this.tableSearch = Object.assign(this.tableSearch, tableSearchFromState);
        }
    }

    ngOnInit(): void {
        this.refresh();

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

    onSortOrderChange(sortField: string, sortOrder: string | null): void {
        this.tableSearch.setSort(sortField, sortOrder);
        this.refresh();
    }

    onSearchClicked(): void {
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch = new NzTableSearch<MapSearch>(new MapSearch(), 'name');
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }
        this.tableSearch.search.accountId = this.accountId;

        // Fetch both map types and map data simultaneously
        forkJoin({
            mapTypes: this.mapTypeService.getAllAtOnce(),
            maps: this.service.getAllAtOnce(this.tableSearch),
        }).subscribe(results => {
            this.mapTypes = results.mapTypes.data; // Extract data from table data response
            this.tableData = results.maps;

            // Group maps by map type
            this.groupedMaps = {};

            // Initialize empty arrays for all map types
            this.mapTypes.forEach(mapType => {
                this.groupedMaps[mapType.id] = [];
            });

            // Add maps to their respective type groups
            this.tableData.data.forEach(map => {
                if (!this.groupedMaps[map.mapTypeId]) {
                    this.groupedMaps[map.mapTypeId] = [];
                }
                this.groupedMaps[map.mapTypeId].push(map);
            });
            this.store.dispatch(new AddSearchState(MapsListComponent.SEARCH_STATE_KEY, this.tableSearch));
        });
    }

    addEditMap(map: Map | null = null, isEvacuationMapType: boolean | null = null): void {
        // Determine if this is an evacuation map based on the map's mapType
        const isEvacuationMap = map
            ? this.mapTypes.find(mt => mt.id === map.mapTypeId)?.isEvacuationMapType || false
            : isEvacuationMapType || false;

        const modalRef = this.modalService.create<MapFormComponent, MapModalData, Map>({
            nzTitle: map ? `Edit ${isEvacuationMap ? 'Evacuation ' : ''}Map` : `Add ${isEvacuationMap ? 'Evacuation ' : ''}Map`,
            nzContent: MapFormComponent,
            nzData: { accountId: this.accountId, map: map, isEvacuationMap: isEvacuationMap },
            nzFooter: null,
            nzWidth: '600px',
        });
        modalRef.afterClose.subscribe((map: Map | undefined) => {
            if (!map) {
                return;
            }
            this.refresh();
        });
    }

    deactivateMap(map: Map) {
        this.service.delete(map.id).subscribe({
            next: () => {
                this.message.success(Messages.mapDeactivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    activateMap(map: Map) {
        this.service.restore(map.id).subscribe({
            next: () => {
                this.message.success(Messages.mapActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.refresh();
            },
        });
    }

    onDownloadFile = (mapPath: string): void => {
        this.service.getMapFile({ path: mapPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(mapPath) || 'map');
        });
    };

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

    hasMapLink(map: Map): boolean {
        return map.hasFullAddress;
    }

    googleMapLink(map: Map): string {
        return this.googleMapService.createMapsLink(map.fullAddress);
    }

    private handleUploadComplete() {
        // Process upload responses
        const uploadedResponses = this.queueUploadService.getUploadResponses();
        const plainUploadedMaps = uploadedResponses.reduce((acc, curr) => acc.concat(curr.response), []);
        this.uploadedMaps = plainUploadedMaps.map(response => plainToClass(Map, response as object));
        this.refresh();
    }

    private isOkButtonDisabled(status: UploadStatusType): boolean {
        return status !== 'completed';
    }

    private isCancelButtonDisabled(status: UploadStatusType): boolean {
        return status !== 'in-progress';
    }

    uploadMaps(): void {
        this.uploadStatus = 'not-started';
        this.uploadedMaps = [];
        this.fileList = [];
        this.progressMap = {};
        this.queueStatus = { active: 0, queued: 0, total: 0, completed: 0 };
        this.queueUploadService.initialize(this.uploadUrl, 'maps');

        if (this.uploadModalRef) {
            this.uploadModalRef.destroy();
        }

        this.uploadModalRef = this.modalService.create({
            nzContent: this.tplUploadMaps,
            nzWidth: '800px',
            nzOkDisabled: this.isOkButtonDisabled(this.uploadStatus),
            nzCancelDisabled: this.isCancelButtonDisabled(this.uploadStatus),
            nzOnOk: () => {
                const updatedMapTypes = this.uploadedMaps.map(up => ({ id: up.id, mapTypeId: up.mapTypeId }));
                return this.service.updateMapTypes(updatedMapTypes).subscribe(() => {
                    this.message.success(Messages.mapTypeUpdateSuccess, '', {
                        nzKey: 'key',
                    });
                    this.refresh();
                    return true;
                });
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
}
