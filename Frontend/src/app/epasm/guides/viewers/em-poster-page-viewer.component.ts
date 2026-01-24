import { Component, OnInit } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { EmergencyMapPosterPage, defaultGuideSectionConfiguration } from 'src/app/models/types/guides.type';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { MapService } from '../../../maps/map.service';
import { Map, MapSearch } from '../../../models/map';
import { NzTableSearch } from '../../../utilities/nz-table.adapter';
import { MapFormComponent } from '../../../maps/map-form.component';
import { NzUploadFile } from 'ng-zorro-antd/upload';

@Component({
    selector: 'app-em-poster-page-viewer',
    templateUrl: './em-poster-page-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class EmergencyMapPosterPageViewerComponent extends BaseSectionViewerComponent implements OnInit {
    posterPage: EmergencyMapPosterPage = {
        title: '',
        emblem: '',
        mapId: null,
    };

    // Map properties
    maps: Map[] = [];
    mapsLoading = false;

    constructor(
        private modalService: NzModalService,
        private mapService: MapService
    ) {
        super();
    }

    ngOnInit(): void {
        this.parseCoverPage();
        this.loadMaps();
    }

    parseCoverPage(): void {
        // Default cover page content
        const defaultCoverPage: EmergencyMapPosterPage = {
            title: '',
            emblem: '',
            mapId: null,
        };

        if (this.section && this.section.data) {
            const sectionData = this.section.data as EmergencyMapPosterPage;

            // Create merged cover page with defaults for any missing properties
            this.posterPage = {
                title: sectionData.title || defaultCoverPage.title,
                emblem: sectionData.emblem || defaultCoverPage.emblem,
                mapId: sectionData.mapId || defaultCoverPage.mapId,
            };
        } else {
            this.posterPage = { ...defaultCoverPage };
        }

        if (!this.guideConfiguration) {
            this.guideConfiguration = defaultGuideSectionConfiguration;
        }
    }

    loadMaps(): void {
        this.mapsLoading = true;
        const search = new NzTableSearch<MapSearch>(new MapSearch(), 'name');
        search.search.accountId = this.guide.accountId;

        this.mapService.getAllAtOnce(search).subscribe({
            next: response => {
                this.maps = response.data.filter(map => !map.isEvacuationMap); // Only non-evaluation maps
                this.mapsLoading = false;
            },
            error: () => {
                this.mapsLoading = false;
            },
        });
    }

    onMapChange(mapId: number | null): void {
        this.posterPage = { ...this.posterPage, mapId };
        this.section.data = this.posterPage as never;
        this.updateSection();
    }

    addMap(): void {
        const modalRef: NzModalRef = this.modalService.create({
            nzTitle: 'Add New Map',
            nzContent: MapFormComponent,
            nzWidth: '60%',
            nzData: { accountId: this.guide.accountId, map: null, isEvacuationMap: false },
            nzFooter: null,
        });

        modalRef.afterClose.subscribe(result => {
            if (result) {
                this.loadMaps(); // Refresh maps list
            }
        });
    }

    beforeUploadEmblem = (file: NzUploadFile): boolean => {
        // Check if file is an image
        if (!file.type?.startsWith('image/')) {
            console.error('Please select an image file.');
            return false;
        }

        // Check file size (limit to 5MB)
        const maxSize = 5 * 1024 * 1024; // 5MB in bytes
        if (file.size && file.size > maxSize) {
            console.error('File size must be less than 5MB.');
            return false;
        }

        // Convert file to data URL
        const reader = new FileReader();
        reader.onload = e => {
            this.posterPage.emblem = e.target?.result as string;
            this.section.data = this.posterPage as never;
            this.updateSection();
        };
        reader.readAsDataURL(file as any);

        // Return false to prevent automatic upload
        return false;
    };

    removeEmblem(): void {
        this.posterPage.emblem = '';
        this.section.data = this.posterPage as never;
        this.updateSection();
    }
}
