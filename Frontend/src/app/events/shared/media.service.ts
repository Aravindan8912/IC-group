import { Injectable, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import * as urls from '../../utilities/urls';
import { Constant } from '../../utilities/constants';

/**
 * Service to handle media (images/videos) operations including viewing, uploading, and deletion
 */
@Injectable({
    providedIn: 'root',
})
export class MediaService {
    private signedUrlCache = new Map<string, string>();
    private loadingUrls = new Set<string>();

    constructor(
        private http: HttpClient,
        private message: NzNotificationService
    ) {}

    /**
     * Check if a URL is a video file based on extension
     */
    isVideoFile(url: string): boolean {
        if (!url) return false;
        const videoExtensions = ['.mp4', '.mov', '.avi', '.webm', '.mkv', '.flv', '.wmv', '.m4v'];
        const lowerUrl = url.toLowerCase();
        return videoExtensions.some(ext => lowerUrl.includes(ext));
    }

    /**
     * Get signed URL for a photo/video, returns cached if available or placeholder
     */
    getSignedUrl(photoUrl: string, eventId: number, cdr?: ChangeDetectorRef): string {
        if (!photoUrl) return '';

        // Return cached URL if available
        if (this.signedUrlCache.has(photoUrl)) {
            return this.signedUrlCache.get(photoUrl)!;
        }

        // Avoid multiple simultaneous requests for the same URL
        if (!this.loadingUrls.has(photoUrl)) {
            this.loadingUrls.add(photoUrl);
            this.loadSignedUrl(photoUrl, eventId, cdr);
        }

        // Return placeholder image while loading
        return Constant.imagePlaceholder;
    }

    /**
     * Load signed URL from backend and cache it
     */
    private async loadSignedUrl(photoUrl: string, eventId: number, cdr?: ChangeDetectorRef): Promise<void> {
        try {
            const response = await this.http
                .post<{ path: string }>(`${urls.EmergencyEventUrls.base}/${eventId}/get-chat-photo`, {
                    path: photoUrl,
                })
                .toPromise();

            if (response?.path) {
                this.signedUrlCache.set(photoUrl, response.path);
                if (cdr) {
                    cdr.detectChanges(); // Trigger change detection to update the UI
                }
            }
        } catch (error) {
            console.error('Error getting signed URL:', error);
        } finally {
            this.loadingUrls.delete(photoUrl);
        }
    }

    /**
     * Get cached signed URL without triggering a load
     */
    getCachedSignedUrl(photoUrl: string): string | undefined {
        return this.signedUrlCache.get(photoUrl);
    }

    /**
     * Check if a signed URL is cached
     */
    hasSignedUrl(photoUrl: string): boolean {
        return this.signedUrlCache.has(photoUrl);
    }

    /**
     * View image/video - loads signed URL before showing if needed
     * Returns the signed URL to display and whether to show the viewer
     */
    async prepareMediaForViewing(mediaUrl: string, eventId: number): Promise<{ signedUrl: string; shouldShow: boolean }> {
        // Check if we already have the signed URL cached
        if (this.signedUrlCache.has(mediaUrl)) {
            return {
                signedUrl: this.signedUrlCache.get(mediaUrl)!,
                shouldShow: true,
            };
        }

        // For videos, wait for the signed URL to load before showing the viewer
        if (this.isVideoFile(mediaUrl)) {
            try {
                await this.loadSignedUrl(mediaUrl, eventId);
                const signedUrl = this.signedUrlCache.get(mediaUrl);
                if (signedUrl) {
                    return {
                        signedUrl: signedUrl,
                        shouldShow: true,
                    };
                }
            } catch (error) {
                console.error('Error loading video:', error);
                this.message.error('Failed to load video', '', { nzKey: 'key' });
            }
            return { signedUrl: '', shouldShow: false };
        } else {
            // For images, return placeholder and load in background
            this.loadSignedUrl(mediaUrl, eventId);
            return {
                signedUrl: this.getSignedUrl(mediaUrl, eventId),
                shouldShow: true,
            };
        }
    }

    /**
     * Clear the cache (useful for cleanup or forced refresh)
     */
    clearCache(): void {
        this.signedUrlCache.clear();
        this.loadingUrls.clear();
    }

    /**
     * Remove specific URL from cache
     */
    removeCachedUrl(photoUrl: string): void {
        this.signedUrlCache.delete(photoUrl);
        this.loadingUrls.delete(photoUrl);
    }

    /**
     * Upload media files (images and videos) to S3
     * Returns array of S3 keys
     */
    async uploadMediaFiles(files: File[], eventId: number): Promise<string[]> {
        const uploadPromises = files.map(async file => {
            const isVideo = file.type.startsWith('video/');

            if (isVideo) {
                // For videos: get pre-signed URL and upload directly to S3
                return await this.uploadVideoDirectly(file, eventId);
            } else {
                // For images: upload through API server
                return await this.uploadImageThroughAPI(file, eventId);
            }
        });

        return await Promise.all(uploadPromises);
    }

    /**
     * Upload image through API server
     */
    private async uploadImageThroughAPI(file: File, eventId: number): Promise<string> {
        const formData = new FormData();
        formData.append('photos', file);

        const response = await this.http.post<any>(`${urls.EmergencyEventUrls.base}/${eventId}/upload-chat-photo`, formData).toPromise();

        if (response?.key) {
            return response.key;
        }
        throw new Error('No file key returned');
    }

    /**
     * Upload video directly to S3 using pre-signed URL
     */
    private async uploadVideoDirectly(file: File, eventId: number): Promise<string> {
        // Step 1: Get pre-signed URL from backend
        const preSignedResponse = await this.http
            .post<{ url: string; key: string }>(`${urls.EmergencyEventUrls.base}/${eventId}/get-presigned-upload-url`, {
                fileName: file.name,
                fileType: file.type,
            })
            .toPromise();

        if (!preSignedResponse?.url || !preSignedResponse?.key) {
            throw new Error('Failed to get pre-signed URL');
        }

        // Step 2: Upload directly to S3 using pre-signed URL
        await this.http
            .put(preSignedResponse.url, file, {
                headers: {
                    'Content-Type': file.type,
                },
            })
            .toPromise();

        // Step 3: Return the S3 key
        return preSignedResponse.key;
    }

    /**
     * Delete media file from S3
     */
    async deleteMediaFile(photoUrl: string, eventId: number): Promise<void> {
        await this.http
            .post<boolean>(`${urls.EmergencyEventUrls.base}/${eventId}/delete-chat-photo`, {
                path: photoUrl,
            })
            .toPromise();

        // Remove from cache
        this.removeCachedUrl(photoUrl);
    }
}
