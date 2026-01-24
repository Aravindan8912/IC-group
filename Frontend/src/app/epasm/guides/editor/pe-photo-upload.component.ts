import { Component, EventEmitter, Input, OnInit, Output, ViewChild, HostListener } from '@angular/core';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { NzUploadChangeParam } from 'ng-zorro-antd/upload';
import { NzCarouselComponent } from 'ng-zorro-antd/carousel';
import { GuideService } from '../guide.service';
import * as urls from 'src/app/utilities/urls';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
    selector: 'app-pe-photo-upload',
    templateUrl: './pe-photo-upload.component.html',
})
export class ParentEmergencyPhotoUploadComponent implements OnInit {
    @Input() currentImagePath = '';
    @Output() imageSelected = new EventEmitter<string>();
    @ViewChild('carousel') carousel!: NzCarouselComponent;

    uploadUrl = urls.GuideUrls.uploadImage;
    selectedImagePath = '';
    libraryImages: string[] = [];
    libraryImageBatches: string[][] = [];

    // Cache for image URLs to prevent multiple API calls
    imageUrlCache: Map<string, string> = new Map();
    currentImageUrl = '';
    selectedImageUrl = '';
    selectedTabIndex = 0;
    currentSlideIndex = 0;

    constructor(
        private modal: NzModalRef,
        private guideService: GuideService
    ) {}

    ngOnInit(): void {
        this.selectedImagePath = this.currentImagePath || '';
        this.initializeLibraryImages();
        this.loadCurrentImage();
        this.loadLibraryImages();
    }

    @HostListener('window:resize')
    onResize(): void {
        // Re-batch images when window is resized
        this.batchImages();
    }

    /**
     * Get the number of columns per slide based on screen width
     * Matches the grid-cols-1 md:grid-cols-3 lg:grid-cols-4 breakpoints
     */
    getColumnsPerSlide(): number {
        const width = window.innerWidth;
        if (width >= 1024) {
            // lg breakpoint - 4 columns
            return 4;
        } else if (width >= 768) {
            // md breakpoint - 3 columns
            return 3;
        } else {
            // mobile - 1 column
            return 1;
        }
    }

    initializeLibraryImages(): void {
        // Generate library image paths from school-lib-001.jpeg to school-lib-013.jpeg
        for (let i = 1; i <= 13; i++) {
            const imageNumber = i.toString().padStart(3, '0');
            this.libraryImages.push(`assets/guide-images/library/school-lib-${imageNumber}.jpeg`);
        }

        // Batch images based on screen size
        this.batchImages();
    }

    /**
     * Group images into batches based on current screen size
     */
    batchImages(): void {
        const columnsPerSlide = this.getColumnsPerSlide();
        this.libraryImageBatches = [];
        for (let i = 0; i < this.libraryImages.length; i += columnsPerSlide) {
            this.libraryImageBatches.push(this.libraryImages.slice(i, i + columnsPerSlide));
        }
    }

    loadCurrentImage(): void {
        if (this.currentImagePath && this.currentImagePath.trim() !== '') {
            this.loadImageUrl(this.currentImagePath).subscribe(url => {
                this.currentImageUrl = url || '';
            });
        }
    }

    loadLibraryImages(): void {
        // Pre-load all library image URLs
        this.libraryImages.forEach(imagePath => {
            this.loadImageUrl(imagePath).subscribe();
        });
    }

    loadImageUrl(path: string): Observable<string> {
        // Check cache first
        if (this.imageUrlCache.has(path)) {
            return of(this.imageUrlCache.get(path)!);
        }

        // All images (library and uploaded) use the service to get AWS S3 signed URL
        return this.guideService.getImage({ path }).pipe(
            map(response => {
                const url = response.path || path;
                this.imageUrlCache.set(path, url);
                return url;
            })
        );
    }

    getImageUrl(path: string): string | null {
        return this.imageUrlCache.get(path) || null;
    }

    selectLibraryImage(imagePath: string): void {
        this.selectedImagePath = imagePath;
        // Load the selected image URL
        this.loadImageUrl(imagePath).subscribe(url => {
            this.selectedImageUrl = url || '';
        });
    }

    handleUploadChange(info: NzUploadChangeParam): void {
        if (info.file.status === 'done') {
            if (info.file.response && info.file.response.key) {
                // Set the uploaded image path
                this.selectedImagePath = `${info.file.response.key}`;
                // Load the uploaded image URL
                this.loadImageUrl(this.selectedImagePath).subscribe(url => {
                    this.selectedImageUrl = url || '';
                });
            }
        } else if (info.file.status === 'error') {
            console.error('Upload failed:', info.file.error);
        }
    }

    deleteUploadedImage(filePath: string): void {
        // Only delete if it's not a library image
        if (!filePath.includes('/library/')) {
            this.guideService.deleteImage({ path: filePath }).subscribe({
                next: success => {
                    console.log('Image deleted successfully:', success);
                },
                error: error => {
                    console.error('Error deleting image:', error);
                },
            });
        }
    }

    confirmSelection(): void {
        if (this.selectedImagePath) {
            this.imageSelected.emit(this.selectedImagePath);
        }
        this.modal.destroy();
    }

    cancel(): void {
        this.modal.destroy();
    }

    getPreviewTitle(): string {
        if (this.selectedImagePath && this.selectedImagePath !== this.currentImagePath) {
            return 'New Selection';
        } else if (this.currentImagePath && this.currentImagePath !== '') {
            return 'Current Image';
        }
        return 'Image Preview';
    }

    getPreviewImageUrl(): string | null {
        if (this.selectedImagePath && this.selectedImagePath !== this.currentImagePath) {
            return this.selectedImageUrl;
        } else if (this.currentImagePath && this.currentImagePath !== '') {
            return this.currentImageUrl;
        }
        return '';
    }

    getImageName(imagePath: string): string {
        const fileName = imagePath.split('/').pop() || '';
        const nameWithoutExt = fileName.replace(/\.[^/.]+$/, '');
        return nameWithoutExt.replace(/school-lib-/, 'Image ').replace(/-/g, ' ');
    }

    onTabChange(index: number): void {
        this.selectedTabIndex = index;
    }

    previousSlide(): void {
        this.carousel.pre();
    }

    nextSlide(): void {
        this.carousel.next();
    }

    onSlideChange(currentIndex: number): void {
        this.currentSlideIndex = currentIndex;
    }

    removeImage(): void {
        const imageToRemove = this.selectedImagePath !== this.currentImagePath ? this.selectedImagePath : this.currentImagePath;

        if (imageToRemove) {
            // Delete from server if not a library image
            this.deleteUploadedImage(imageToRemove);

            if (this.selectedImagePath !== this.currentImagePath) {
                // Removing a new selection - revert to current
                this.selectedImagePath = this.currentImagePath;
                this.selectedImageUrl = this.currentImageUrl;
            } else {
                // Removing current image - clear everything
                this.selectedImagePath = '';
                this.selectedImageUrl = '';
                this.currentImageUrl = '';
                this.imageSelected.emit('');
            }
        }
    }
}
