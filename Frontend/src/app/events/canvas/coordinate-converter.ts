import { Canvas } from 'fabric';
import { MapTab } from '../../models/types/map-tab.type';
import { MapPin } from '../../models/types/pin.type';

/**
 * CoordinateConverter - Utility class for converting between canvas and relative coordinates
 *
 * This utility solves the cross-screen-size positioning problem for pins on canvas images.
 * Without coordinate conversion, pins placed at absolute canvas coordinates (e.g., 1000x200)
 * would appear in different visual locations when viewed on different screen sizes or zoom levels.
 *
 * PROBLEM:
 * - Canvas coordinates are absolute pixel positions (e.g., x: 1000, y: 200)
 * - Different screen sizes have different canvas dimensions
 * - Zoom and pan operations change the coordinate space
 * - A pin at (1000, 200) on a 16" screen appears elsewhere on a 24" screen
 *
 * SOLUTION:
 * - Store pin positions as relative coordinates (0-1 range) within the image bounds
 * - Convert between canvas coordinates and relative coordinates automatically
 * - Pins maintain their visual position on the image regardless of screen size/zoom
 *
 * HOW IT WORKS:
 *
 * 1. CANVAS TO RELATIVE (when adding/moving pins):
 *    Canvas Click (1000, 200)
 *    → Find image bounds (left: 100, top: 50, width: 1800, height: 1200)
 *    → Calculate relative position: ((1000-100)/1800, (200-50)/1200) = (0.5, 0.125)
 *    → Store relative coordinates (0.5, 0.125)
 *
 * 2. RELATIVE TO CANVAS (when rendering pins):
 *    Relative coordinates (0.5, 0.125)
 *    → Find current image bounds (may be different due to screen size/zoom)
 *    → Calculate canvas position: (0.5 * bounds.width + bounds.left, 0.125 * bounds.height + bounds.top)
 *    → Pin appears at correct visual location on image
 *
 * KEY BENEFITS:
 * - Cross-screen compatibility: Same visual position across 16" and 24" monitors
 * - Zoom independence: Pins stay in place when zooming in/out
 * - Pan independence: Pins move with the image when panning
 * - Automatic transformation handling: No manual coordinate math needed
 *
 * FABRIC.JS INTEGRATION:
 * - Uses getBoundingRect() to get transformed image bounds
 * - Accounts for all Fabric.js transformations (zoom, pan, scale, rotation)
 * - Works with Fabric.js viewport transformation matrix
 *
 * COORDINATE SPACES:
 * - Canvas space: Absolute pixel coordinates within the canvas element
 * - Image space: Coordinates relative to the image content (0-1 range)
 * - Screen space: Browser viewport coordinates (handled by Fabric.js)
 */
export class CoordinateConverter {
    /**
     * Convert canvas coordinates to relative coordinates (0-1) based on image bounds
     *
     * This method takes absolute canvas pixel coordinates and converts them to normalized
     * coordinates (0-1) relative to the image's current bounding box. The relative coordinates
     * represent the position as a percentage of the image's width and height.
     *
     * @param mapTab - The map tab containing the canvas and image
     * @param canvasX - Absolute X coordinate in canvas space
     * @param canvasY - Absolute Y coordinate in canvas space
     * @returns Object containing relative coordinates and original image dimensions
     *
     * Example:
     * - Image bounds: left=100, top=50, width=800, height=600
     * - Canvas click: x=500, y=350
     * - Result: relativeX=0.5, relativeY=0.5 (center of image)
     */
    static convertCanvasToRelative(
        mapTab: MapTab,
        canvasX: number,
        canvasY: number
    ): {
        relativeX: number;
        relativeY: number;
        originalWidth: number;
        originalHeight: number;
    } {
        // Fallback for missing canvas
        if (!mapTab.canvas) {
            return { relativeX: 0, relativeY: 0, originalWidth: 800, originalHeight: 600 };
        }

        // Find the background image object on the canvas
        // In this application, the image is added as a Fabric.js object, not as backgroundImage
        const imageObject = mapTab.canvas.getObjects().find(obj => obj.type === 'image') as any;
        if (!imageObject) {
            return { relativeX: 0, relativeY: 0, originalWidth: 800, originalHeight: 600 };
        }

        // Get original image dimensions (before any scaling/transformation)
        const originalWidth = imageObject.width || 800;
        const originalHeight = imageObject.height || 600;

        // Get the image's current bounding rectangle in canvas coordinate space
        // getBoundingRect() automatically accounts for all transformations:
        // - Canvas zoom level
        // - Viewport panning
        // - Image scaling
        // - Image rotation (if any)
        const imageBounds = imageObject.getBoundingRect();

        // Calculate relative position within the image bounds
        // relativeX/Y will be between 0-1, where:
        // - 0,0 = top-left corner of image
        // - 1,1 = bottom-right corner of image
        // - 0.5,0.5 = center of image
        const relativeX = (canvasX - imageBounds.left) / imageBounds.width;
        const relativeY = (canvasY - imageBounds.top) / imageBounds.height;

        return { relativeX, relativeY, originalWidth, originalHeight };
    }

    /**
     * Convert relative coordinates (0-1) to current canvas coordinates
     *
     * This method takes normalized coordinates (0-1) and converts them back to absolute
     * canvas pixel coordinates based on the image's current bounding box. This allows
     * pins to be rendered at the correct visual location regardless of screen size or zoom.
     *
     * @param canvas - The Fabric.js canvas instance
     * @param pin - The pin object containing relative coordinates
     * @returns Object containing canvas X and Y coordinates
     *
     * Example:
     * - Stored relative coordinates: relativeX=0.5, relativeY=0.5
     * - Current image bounds: left=200, top=100, width=1600, height=1200
     * - Result: x=1000, y=700 (center of current image bounds)
     */
    static convertRelativeToCanvas(canvas: Canvas, pin: MapPin): { x: number; y: number } {
        // Fallback to stored canvas coordinates if relative coordinates are missing
        // This provides backward compatibility with pins created before relative coordinates
        if (pin.relativeX === undefined || pin.relativeY === undefined) {
            return { x: pin.canvasX || 0, y: pin.canvasY || 0 };
        }

        // Find the background image object on the canvas
        const imageObject = canvas.getObjects().find(obj => obj.type === 'image') as any;
        if (!imageObject) {
            // Fallback to stored canvas coordinates if image not found
            return { x: pin.canvasX || 0, y: pin.canvasY || 0 };
        }

        // Get the image's current bounding rectangle in canvas coordinate space
        // This will be different from the original bounds if:
        // - User has zoomed in/out
        // - User has panned the image
        // - Screen size has changed
        // - Canvas has been resized
        const imageBounds = imageObject.getBoundingRect();

        // Convert relative coordinates (0-1) back to absolute canvas coordinates
        // This places the pin at the same visual location on the image content
        const x = imageBounds.left + pin.relativeX * imageBounds.width;
        const y = imageBounds.top + pin.relativeY * imageBounds.height;

        return { x, y };
    }
}
