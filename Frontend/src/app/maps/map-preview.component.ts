import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { MapService } from './map.service';
import { Map } from '../models/map';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import * as pdfjsLib from 'pdfjs-dist';

@Component({
    selector: 'app-map-preview',
    templateUrl: './map-preview.component.html',
})
export class MapPreviewComponent implements OnChanges, OnDestroy {
    @Input() mapId: number | null = null;
    @Input() width = '100%';
    @Input() height = '400px';
    @Input() showLoadingSpinner = true;

    mapPreviewUrl: SafeUrl | null = null;
    mapLoading = false;
    mapType: 'image' | 'pdf' | null = null;
    selectedMap: Map | null = null;
    mapError = false;

    constructor(
        private mapService: MapService,
        private sanitizer: DomSanitizer
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['mapId'] && this.mapId) {
            this.loadMapPreview(this.mapId);
        } else if (changes['mapId'] && !this.mapId) {
            this.clearMapPreview();
        }
    }

    ngOnDestroy(): void {
        this.clearMapPreview();
    }

    private loadMapPreview(mapId: number): void {
        // Clear previous preview
        this.clearMapPreview();

        this.mapLoading = true;
        this.mapError = false;

        // First get the map details
        this.mapService.get(mapId).subscribe({
            next: map => {
                this.selectedMap = map;
                if (map.file) {
                    this.loadMapFile(map);
                } else {
                    this.mapLoading = false;
                    this.mapError = true;
                }
            },
            error: () => {
                this.mapLoading = false;
                this.mapError = true;
            },
        });
    }

    private loadMapFile(map: Map): void {
        if (!map.file) {
            this.mapLoading = false;
            this.mapError = true;
            return;
        }

        // Get the file blob
        this.mapService.getMapFileBlob({ path: map.file }).subscribe({
            next: blob => {
                // Determine file type
                const fileExtension = map.file!.toLowerCase().split('.').pop();

                if (fileExtension === 'pdf') {
                    this.mapType = 'pdf';
                    this.renderPdfPreview(blob);
                } else if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(fileExtension || '')) {
                    this.mapType = 'image';
                    this.renderImagePreview(blob);
                } else {
                    this.mapLoading = false;
                    this.mapError = true;
                }
            },
            error: () => {
                this.mapLoading = false;
                this.mapError = true;
            },
        });
    }

    private renderImagePreview(blob: Blob): void {
        const imageUrl = URL.createObjectURL(blob);
        this.mapPreviewUrl = this.sanitizer.bypassSecurityTrustUrl(imageUrl);
        this.mapLoading = false;
    }

    private async renderPdfPreview(blob: Blob): Promise<void> {
        try {
            // Set PDF.js worker source
            pdfjsLib.GlobalWorkerOptions.workerSrc = '/assets/pdfjs/pdf.worker.min.js';

            // Convert blob to array buffer
            const arrayBuffer = await blob.arrayBuffer();

            // Load the PDF
            const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
            const pdf = await loadingTask.promise;

            // Get the first page
            const page = await pdf.getPage(1);

            // Get viewport for rendering
            const viewport = page.getViewport({ scale: 1.5 }); // Higher scale for better quality

            // Create canvas for rendering
            const canvas = document.createElement('canvas');
            canvas.width = viewport.width;
            canvas.height = viewport.height;

            const context = canvas.getContext('2d');
            if (!context) {
                throw new Error('Could not get canvas context');
            }

            // Render the PDF page to canvas
            await page.render({
                canvasContext: context,
                viewport: viewport,
            }).promise;

            // Convert canvas to blob URL
            const imageUrl = canvas.toDataURL();
            this.mapPreviewUrl = this.sanitizer.bypassSecurityTrustUrl(imageUrl);
            this.mapLoading = false;
        } catch (error) {
            this.mapLoading = false;
            this.mapError = true;
        }
    }

    private clearMapPreview(): void {
        if (this.mapPreviewUrl) {
            // Clean up blob URL to prevent memory leaks
            // SafeUrl may be a string or SafeUrl object, so we need to extract the actual URL
            const url = this.mapPreviewUrl.toString();
            if (url.startsWith('blob:')) {
                URL.revokeObjectURL(url);
            }
        }
        this.mapPreviewUrl = null;
        this.mapType = null;
        this.selectedMap = null;
        this.mapError = false;
    }
}
