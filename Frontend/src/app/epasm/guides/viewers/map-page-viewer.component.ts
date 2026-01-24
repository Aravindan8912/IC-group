import { Component, OnInit, ViewChild } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { Map, MapSearch } from 'src/app/models/map';
import { MapService } from 'src/app/maps/map.service';
import { NzTableSearch } from 'src/app/utilities/nz-table.adapter';
import { SaveAsHelper } from 'src/app/utilities/save-as.helper';
import { FileHelper } from 'src/app/utilities/file.helper';
import { NzCarouselComponent } from 'ng-zorro-antd/carousel';
import { defaultGuideSectionConfiguration } from 'src/app/models/types/guides.type';

@Component({
    selector: 'app-map-page-viewer',
    templateUrl: './map-page-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class MapPageViewerComponent extends BaseSectionViewerComponent implements OnInit {
    @ViewChild('mapCarousel') mapCarousel!: NzCarouselComponent;
    maps: Map[] = [];
    loading = false;
    currentMapIndex = 0;

    constructor(private mapService: MapService) {
        super();
    }

    ngOnInit(): void {
        this.loadMaps();

        if (!this.guideConfiguration) {
            this.guideConfiguration = defaultGuideSectionConfiguration;
        }
    }

    loadMaps(): void {
        if (!this.guide?.accountId) {
            return;
        }

        this.loading = true;
        const search = new NzTableSearch<MapSearch>(new MapSearch(), 'name');
        search.search.accountId = this.guide.accountId;
        search.search.records = 'active';

        this.mapService.getAllAtOnce(search).subscribe({
            next: response => {
                this.maps = response.data;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    onDownloadFile(mapPath: string): void {
        this.mapService.getMapFile({ path: mapPath }).subscribe(signedUrlPath => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(mapPath) || 'map');
        });
    }

    isImageFile(filePath: string): boolean {
        const extension = filePath.split('.').pop()?.toLowerCase() || '';
        return ['jpg', 'jpeg', 'png', 'gif', 'svg', 'webp'].includes(extension);
    }

    isPdfFile(filePath: string): boolean {
        const extension = filePath.split('.').pop()?.toLowerCase() || '';
        return extension === 'pdf';
    }

    getFileUrl(filePath: string): string {
        return filePath || '';
    }

    changeMap(event: { from: number; to: number }): void {
        this.currentMapIndex = event.to;
    }

    nextMap(): void {
        this.currentMapIndex = (this.currentMapIndex + 1) % this.maps.length;
        this.mapCarousel.next();
    }

    prevMap(): void {
        this.currentMapIndex = (this.currentMapIndex - 1 + this.maps.length) % this.maps.length;
        this.mapCarousel.pre();
    }
}
