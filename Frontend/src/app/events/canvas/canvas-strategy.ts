import { Canvas, Point } from 'fabric';
import { MapTab } from '../../models/types/map-tab.type';
import { PinManager } from './pin-manager';

/**
 * Abstract strategy for canvas operations
 * This follows the Strategy Pattern to provide different implementations
 * for different document types (PDF vs Images)
 */
export abstract class CanvasStrategy {
    // Constants for zoom
    protected readonly MIN_ZOOM = 0.1;
    protected readonly MAX_ZOOM = 5.0;
    protected readonly ZOOM_STEP = 0.025;

    /**
     * Initialize a canvas for the given map tab
     */
    abstract initializeCanvas(tab: MapTab, canvasEl: HTMLCanvasElement, pinManager?: PinManager): Canvas;

    /**
     * Load document content into the canvas
     */
    abstract loadContent(tab: MapTab): Promise<void>;

    /**
     * Zoom in the canvas
     */
    abstract zoomIn(tab: MapTab): void;

    /**
     * Zoom out the canvas
     */
    abstract zoomOut(tab: MapTab): void;

    /**
     * Reset zoom to fit content
     */
    abstract resetZoom(tab: MapTab): void;

    /**
     * Apply a specific zoom level to the canvas
     */
    abstract applyZoom(tab: MapTab, zoomLevel: number): void;

    /**
     * Enable canvas panning
     */
    abstract enablePanning(tab: MapTab, lastPosX: number, lastPosY: number): void;

    /**
     * Disable canvas panning
     */
    abstract disablePanning(tab: MapTab): void;

    /**
     * Handle canvas click for adding pins
     */
    abstract setupPinMode(tab: MapTab, enabled: boolean): void;

    /**
     * Clean up resources
     */
    abstract dispose(tab: MapTab): void;
}
