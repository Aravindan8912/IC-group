/* eslint-disable @typescript-eslint/no-empty-function */
import { Canvas, FabricImage, Point } from 'fabric';
import { FabricObjectWithPin, MapTab } from '../../models/types/map-tab.type';
import { CanvasStrategy } from './canvas-strategy';
import { PinManager } from './pin-manager';
import { PIN_TYPES, MapPin } from '../../models/types/pin.type';
import { PinContextMenu } from './pin-context-menu';

/**
 * Strategy implementation for image documents
 */
export class ImageCanvasStrategy extends CanvasStrategy {
    // Flag to track dragging state
    private isDragging = false;
    private pinManager?: PinManager;
    private pinContextMenu?: PinContextMenu;

    // Touch zoom variables
    private initialDistance = 0;
    private initialZoom = 1;
    private isPinching = false;
    private pinchAnimationFrame: number | null = null;
    private pendingPinchData: { distance: number; center: Point } | null = null;

    // Long press variables
    private longPressTimer: number | null = null;
    private longPressThreshold = 600; // 600ms for long press

    /**
     * Initialize canvas for image viewing
     */
    initializeCanvas(tab: MapTab, canvasEl: HTMLCanvasElement, pinManager?: PinManager): Canvas {
        this.pinManager = pinManager;
        this.pinContextMenu = new PinContextMenu(pinManager);

        // Find the actual parent container (not the Fabric.js wrapper)
        const parentContainer = canvasEl.closest('.h-full.w-full.relative') as HTMLElement;
        const containerWidth = parentContainer?.clientWidth || 800;
        const containerHeight = parentContainer?.clientHeight || 600;

        const canvas = new Canvas(canvasEl, {
            width: containerWidth,
            height: containerHeight,
            selection: false,
            preserveObjectStacking: true,
            backgroundColor: '#f0f0f0',
            fireRightClick: true,
            stopContextMenu: true,
        });

        // After canvas creation, also resize the Fabric.js wrapper container
        setTimeout(() => {
            const fabricWrapper = canvasEl.parentElement;
            if (fabricWrapper && fabricWrapper.classList.contains('canvas-container')) {
                fabricWrapper.style.width = `${containerWidth}px`;
                fabricWrapper.style.height = `${containerHeight}px`;
            }
        }, 0);

        // Prevent right-click context menu on canvas
        canvasEl.addEventListener('contextmenu', this.preventContextMenu);

        // FIX: Add touch-action CSS to prevent default touch behaviors (pinch-zoom, double-tap zoom, etc.)
        // This ensures our custom touch handlers have full control
        canvasEl.style.touchAction = 'none';
        if (canvasEl.parentElement) {
            canvasEl.parentElement.style.touchAction = 'none';
        }

        // Setup basic interactions
        this.setupCanvasInteractions(canvas, tab);

        return canvas;
    }

    /**
     * Load image into the canvas
     *
     * CENTERING FIX OVERVIEW:
     * This method implements a cross-browser compatible approach to center images:
     * 1. Position image at (0,0) with center origin instead of canvas center
     * 2. Use direct viewport transform manipulation instead of Fabric.js pan methods
     * 3. Calculate simple translation: canvas center = canvasWidth/2, canvasHeight/2
     *
     * This avoids browser-specific differences in Fabric.js absolutePan/relativePan behavior
     * and ensures consistent centering across Chrome, Firefox, Safari, etc.
     */
    async loadContent(tab: MapTab): Promise<void> {
        if (!tab.canvas) return;

        try {
            const img = await FabricImage.fromURL(tab.imageUrl);
            const canvas = tab.canvas as Canvas;
            const canvasWidth = canvas.getWidth();
            const canvasHeight = canvas.getHeight();

            // Get original image dimensions
            const imgWidth = (img as FabricImage).width || 0;
            const imgHeight = (img as FabricImage).height || 0;

            // Calculate initial zoom level to take 100% height and maintain aspect ratio
            const heightRatio = canvasHeight / imgHeight;
            const zoomRatio = heightRatio;

            // CENTERING FIX: Position image at origin (0,0) with center origin
            // This approach ensures consistent centering across all browsers by:
            // 1. Placing the image center at (0,0) in canvas coordinates
            // 2. Using viewport transform to translate it to the actual canvas center
            // 3. Avoiding browser-specific differences in Fabric.js pan methods
            const imageLeft = 0;
            const imageTop = 0;

            img.set({
                left: imageLeft,
                top: imageTop,
                originX: 'center',
                originY: 'center',
                selectable: false,
                hasControls: false,
                hasBorders: false,
                lockMovementX: true,
                lockMovementY: true,
                hoverCursor: 'default',
                scaleX: 1,
                scaleY: 1,
            });

            // Add image to canvas at original size
            canvas.add(img as any);
            canvas.sendObjectToBack(img as any);

            // Set initial canvas zoom to fit the entire image
            canvas.setZoom(zoomRatio);

            // CENTERING FIX: Calculate transform to center the image in loadContent
            // Since image center is at (0,0), we translate it to canvas center
            // This ensures the zoomed image appears perfectly centered in the viewport
            const offsetX = canvasWidth / 2;
            const offsetY = canvasHeight / 2;

            // Apply viewport transform directly for consistent cross-browser behavior
            // Transform matrix: [scaleX, skewX, skewY, scaleY, translateX, translateY]
            // This bypasses Fabric.js pan methods which can behave differently across browsers
            canvas.setViewportTransform([zoomRatio, 0, 0, zoomRatio, offsetX, offsetY]);

            // Update tab zoom level to reflect the canvas zoom
            tab.zoomLevel = zoomRatio;

            canvas.requestRenderAll();

            // Mark image as loaded
            tab.imageLoaded = true;

            // Initialize pin mode state
            tab.pinModeEnabled = false;

            // Render any existing pins
            if (this.pinManager) {
                this.pinManager.renderPins(tab);
            }
        } catch (error) {
            // Handle image loading error
            tab.imageLoaded = true; // Mark as loaded to hide spinner
        }
    }

    /**
     * Helper method to clean up all tooltips from canvas
     */
    private cleanupTooltips(canvas: Canvas): void {
        const existingTooltips = canvas.getObjects().filter((obj: any) => obj.id && obj.id.startsWith('marker-tooltip-'));
        if (existingTooltips.length > 0) {
            existingTooltips.forEach(tooltip => {
                canvas.remove(tooltip);
            });
            canvas.renderAll();
        }
    }

    /**
     * Helper method to close all context menus
     */
    private closeContextMenus(): void {
        const existingMenus = document.querySelectorAll('[id^="pin-context-menu-"]');
        existingMenus.forEach(menu => menu.remove());
    }

    /**
     * Set up mouse and wheel interactions
     */
    private setupCanvasInteractions(canvas: Canvas, tab: MapTab): void {
        // Enable panning with mouse button
        canvas.on('mouse:down', opt => {
            const evt = opt.e as MouseEvent | TouchEvent;

            // FIX: Check for two-finger touch FIRST before any other processing
            // This ensures pinch zoom detection happens immediately without interference
            if ('touches' in evt && evt.touches.length === 2) {
                this.clearLongPress(); // Clear any long press timers
                this.startPinchZoom(evt, canvas, tab);
                evt.preventDefault();
                evt.stopPropagation();
                return false;
            }

            // Clean up tooltips and context menus when clicking/touching on canvas (but not on pins)
            if (!opt.target || !(opt.target as FabricObjectWithPin).customData) {
                this.cleanupTooltips(canvas);
                // Close any open context menus
                this.closeContextMenus();
            }

            // Check if we clicked on a pin (only if not in pin mode)
            if (!tab.pinModeEnabled && opt.target && (opt.target as FabricObjectWithPin).customData) {
                const obj = opt.target as FabricObjectWithPin;
                const pinId = obj.customData?.pinId;

                // Find the pin data
                if (this.pinManager) {
                    const pin = this.pinManager.getPins(tab.mapId).find(p => p.id === pinId);
                    if (pin) {
                        // Find the pin type configuration
                        const pinConfig = PIN_TYPES.find(p => p.type === pin.pinType) || PIN_TYPES[0];

                        // Check for right-click (button 2) - only for mouse events
                        if ('button' in evt && evt.button === 2) {
                            // Get all pins at this location for group selection
                            const pinsAtLocation = this.pinManager.getPinsAtLocation(tab.mapId, pin);
                            this.pinContextMenu?.showPinContextMenu(evt as MouseEvent, tab.mapId, pinsAtLocation, canvas, opt.target);
                            return false;
                        }

                        // Handle touch long press for context menu
                        if ('touches' in evt && evt.touches.length === 1) {
                            this.startLongPress(evt, tab.mapId, pin, canvas, opt.target);
                        }

                        // Generate pin-clicked event for single click/tap (only if not programmatic selection)
                        if (this.pinManager && !this.pinManager.isProgrammaticSelectionActive()) {
                            const customEvent = new CustomEvent('pin-clicked', {
                                detail: {
                                    pinId: pin.id,
                                    mapId: tab.mapId,
                                    comments: pin.comments,
                                    type: pinConfig.type,
                                    photoUrls: pin.photoUrls || [],
                                },
                            });
                            document.dispatchEvent(customEvent);
                        }

                        // Prevent further handling
                        if (opt.e) {
                            opt.e.preventDefault();
                            opt.e.stopPropagation();
                        }
                        return false;
                    }
                }
            }

            if (tab.pinModeEnabled) {
                // If pin mode is enabled, dispatch pin-create event
                const pointer = canvas.getPointer(evt);

                // Trigger pin creation event
                const customEvent = new CustomEvent('pin-create', {
                    detail: {
                        x: pointer.x,
                        y: pointer.y,
                        mapId: tab.mapId,
                    },
                });
                document.dispatchEvent(customEvent);
            } else {
                // Otherwise enable panning
                this.isDragging = true;

                // Handle both mouse and touch events for panning
                let clientX: number, clientY: number;
                if ('touches' in evt && evt.touches.length > 0) {
                    // Touch event - only for single touch
                    if (evt.touches.length === 1) {
                        clientX = evt.touches[0].clientX;
                        clientY = evt.touches[0].clientY;
                        this.enablePanning(tab, clientX, clientY);
                    }
                } else {
                    // Mouse event
                    clientX = (evt as MouseEvent).clientX;
                    clientY = (evt as MouseEvent).clientY;
                    this.enablePanning(tab, clientX, clientY);
                }
            }

            return false;
        });

        // Add handler for object movement to update pin positions
        canvas.on('object:modified', e => {
            if (e.target && (e.target as FabricObjectWithPin).customData && this.pinManager) {
                const obj = e.target as FabricObjectWithPin;
                const pinId = obj.customData?.pinId;

                // Find the pin in the tab's pins array
                const pin = this.pinManager.getPins(tab.mapId).find(p => p.id === pinId);
                if (pin && obj.left !== undefined && obj.top !== undefined) {
                    // Update pin position in canvas coordinates
                    // The pin manager will handle debouncing and socket updates
                    this.pinManager.updatePinPosition(pin, obj.left, obj.top);
                }
            }
        });

        canvas.on('mouse:move', e => {
            if (e && e.target && (e.target as FabricObjectWithPin).customData) {
                return;
            }

            const event = e.e as MouseEvent | TouchEvent;

            // Check for two-finger pinch zoom
            if ('touches' in event && event.touches.length === 2) {
                if (!this.isPinching) {
                    this.startPinchZoom(event, canvas, tab);
                }
                this.handlePinchZoom(event, canvas, tab);
                event.preventDefault();
                event.stopPropagation();
                return;
            }

            // FIX: If pinching is active but fingers lifted, reset
            if (this.isPinching && 'touches' in event && event.touches.length < 2) {
                this.isPinching = false;
                this.initialDistance = 0;
                this.initialZoom = 1;
                this.pendingPinchData = null;
                if (this.pinchAnimationFrame) {
                    cancelAnimationFrame(this.pinchAnimationFrame);
                    this.pinchAnimationFrame = null;
                }
            }

            // Clear long press timer if moving (cancels long press)
            if ('touches' in event) {
                this.clearLongPress();
            }

            // Clean up tooltips when dragging/panning
            if (this.isDragging && !this.isPinching) {
                this.cleanupTooltips(canvas);
                const vpt = canvas.viewportTransform!;

                // Handle both mouse and touch events
                let clientX: number, clientY: number;
                if ('touches' in event && event.touches.length > 0) {
                    // Touch event - only pan with single touch
                    if (event.touches.length === 1) {
                        clientX = event.touches[0].clientX;
                        clientY = event.touches[0].clientY;
                    } else {
                        // Multiple touches, stop panning
                        this.isDragging = false;
                        return;
                    }
                } else {
                    // Mouse event
                    clientX = (event as MouseEvent).clientX;
                    clientY = (event as MouseEvent).clientY;
                }

                vpt[4] += clientX - (tab.lastPostX || 0);
                vpt[5] += clientY - (tab.lastPostY || 0);
                canvas.requestRenderAll();
                tab.lastPostX = clientX;
                tab.lastPostY = clientY;
            }
        });

        canvas.on('mouse:up', e => {
            const event = e.e as MouseEvent | TouchEvent;

            // Clear long press timer on touch end
            if ('touches' in event) {
                this.clearLongPress();
            }

            // Reset pinch zoom if touch ended
            if ('touches' in event && event.touches.length < 2) {
                const wasPinching = this.isPinching;
                this.isPinching = false;
                this.initialDistance = 0;
                this.initialZoom = 1;
                this.pendingPinchData = null;

                // Cancel any pending animation frames
                if (this.pinchAnimationFrame) {
                    cancelAnimationFrame(this.pinchAnimationFrame);
                    this.pinchAnimationFrame = null;
                }

                // Don't disable panning if we were just pinching
                if (wasPinching) {
                    return;
                }
            }

            this.disablePanning(tab);
        });

        // Add mouse wheel zoom support
        canvas.on('mouse:wheel', opt => {
            // Clean up tooltips when zooming
            this.cleanupTooltips(canvas);

            const evt = opt.e as WheelEvent;
            const delta = evt.deltaY;
            let zoom = canvas.getZoom();

            // Apply zoom factor based on wheel direction
            zoom = delta > 0 ? zoom * 0.95 : zoom * 1.05;

            // Limit zoom level
            zoom = Math.min(Math.max(this.MIN_ZOOM, zoom), this.MAX_ZOOM);

            // Zoom from the center of the viewport (consistent with button zoom behavior)
            const center = new Point(canvas.getWidth() / 2, canvas.getHeight() / 2);

            // Apply zoom centered around viewport center
            canvas.zoomToPoint(center, zoom);

            // Update the tab's zoom level
            tab.zoomLevel = zoom;

            // Prevent default scrolling
            evt.preventDefault();
            evt.stopPropagation();

            canvas.requestRenderAll();
        });

        // Add double-click handler for pins
        canvas.on('mouse:dblclick', opt => {
            // Check if we clicked on a pin
            if (opt.target && (opt.target as FabricObjectWithPin).customData) {
                const obj = opt.target as FabricObjectWithPin;
                const pinId = obj.customData?.pinId;

                // Find the pin data
                if (this.pinManager) {
                    const pin = this.pinManager.getPins(tab.mapId).find(p => p.id === pinId);
                    if (pin) {
                        // Find the pin type configuration
                        const pinConfig = PIN_TYPES.find(p => p.type === pin.pinType) || PIN_TYPES[0];

                        // Generate pin-dblclicked event
                        const customEvent = new CustomEvent('pin-dblclicked', {
                            detail: {
                                pinId: pin.id,
                                mapId: tab.mapId,
                                comments: pin.comments,
                                type: pinConfig.label,
                                photoUrls: pin.photoUrls || [],
                            },
                        });
                        document.dispatchEvent(customEvent);

                        // Remove all existing tooltips from canvas
                        this.cleanupTooltips(canvas);

                        // Prevent further handling
                        if (opt.e) {
                            opt.e.stopPropagation();
                        }
                    }
                }
            }
        });
    }

    /**
     * Start pinch zoom gesture
     */
    private startPinchZoom(evt: TouchEvent, canvas: Canvas, tab: MapTab): void {
        // Calculate initial touch distance
        const distance = this.getTouchDistance(evt.touches);

        // Ensure we have valid touches
        if (distance === 0 || evt.touches.length !== 2) {
            return;
        }

        // Clean up tooltips when starting zoom
        this.cleanupTooltips(canvas);

        // Clear any long press timers to prevent conflicts
        this.clearLongPress();

        // Stop panning during pinch
        this.isDragging = false;
        this.isPinching = true;

        // Store initial touch distance and current zoom level
        // The pinch center will be recalculated on each move for smooth, continuous updates
        this.initialDistance = distance;
        this.initialZoom = canvas.getZoom();
    }

    /**
     * Handle pinch zoom during movement
     */
    private handlePinchZoom(evt: TouchEvent, canvas: Canvas, tab: MapTab): void {
        if (!this.isPinching || this.initialDistance === 0) {
            return;
        }

        // Calculate current pinch data
        const currentDistance = this.getTouchDistance(evt.touches);
        const currentCenter = this.getTouchCenter(evt.touches, canvas.getElement());

        // Store the pending pinch data
        this.pendingPinchData = {
            distance: currentDistance,
            center: currentCenter,
        };

        // Cancel any existing animation frame
        if (this.pinchAnimationFrame) {
            cancelAnimationFrame(this.pinchAnimationFrame);
        }

        // Schedule smooth update using requestAnimationFrame
        this.pinchAnimationFrame = requestAnimationFrame(() => {
            if (!this.pendingPinchData || !this.isPinching) {
                return;
            }

            const scale = this.pendingPinchData.distance / this.initialDistance;
            let newZoom = this.initialZoom * scale;

            // Limit zoom level
            newZoom = Math.min(Math.max(this.MIN_ZOOM, newZoom), this.MAX_ZOOM);

            // Apply zoom centered around pinch center
            canvas.zoomToPoint(this.pendingPinchData.center, newZoom);

            // Update the tab's zoom level
            tab.zoomLevel = newZoom;

            canvas.requestRenderAll();

            // Clear the animation frame ID
            this.pinchAnimationFrame = null;
        });
    }

    /**
     * Calculate distance between two touch points
     */
    private getTouchDistance(touches: TouchList): number {
        if (touches.length < 2) return 0;
        const touch1 = touches[0];
        const touch2 = touches[1];
        const dx = touch1.clientX - touch2.clientX;
        const dy = touch1.clientY - touch2.clientY;
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * Calculate center point between two touches in canvas coordinates
     * This properly converts from viewport/client coordinates to canvas coordinates
     * accounting for any zoom and pan transformations
     */
    private getTouchCenter(touches: TouchList, canvasElement: HTMLCanvasElement): Point {
        if (touches.length < 2) return new Point(0, 0);
        const touch1 = touches[0];
        const touch2 = touches[1];
        const rect = canvasElement.getBoundingClientRect();

        // Calculate center in viewport coordinates (relative to canvas element)
        const viewportX = (touch1.clientX + touch2.clientX) / 2 - rect.left;
        const viewportY = (touch1.clientY + touch2.clientY) / 2 - rect.top;

        return new Point(viewportX, viewportY);
    }

    /**
     * Start long press detection for touch context menu
     */
    private startLongPress(evt: TouchEvent, mapId: number, pin: MapPin, canvas: Canvas, target?: any): void {
        // Clear any existing timer
        this.clearLongPress();

        // Start long press timer
        this.longPressTimer = window.setTimeout(() => {
            // Create a mock MouseEvent for the context menu
            const mockMouseEvent = new MouseEvent('contextmenu', {
                clientX: evt.touches[0].clientX,
                clientY: evt.touches[0].clientY,
                bubbles: true,
            });

            // Get all pins at this location for group selection
            const pinsAtLocation = this.pinManager!.getPinsAtLocation(mapId, pin);
            this.pinContextMenu?.showPinContextMenu(mockMouseEvent, mapId, pinsAtLocation, canvas, target);

            // Provide haptic feedback if available
            if ('vibrate' in navigator) {
                navigator.vibrate(50);
            }
        }, this.longPressThreshold);
    }

    /**
     * Clear long press timer
     */
    private clearLongPress(): void {
        if (this.longPressTimer) {
            clearTimeout(this.longPressTimer);
            this.longPressTimer = null;
        }
    }

    /**
     * Enable panning on the canvas
     */
    enablePanning(tab: MapTab, lastPosX: number, lastPosY: number): void {
        if (!tab.canvas) return;

        const canvas = tab.canvas;
        tab.lastPostX = lastPosX;
        tab.lastPostY = lastPosY;

        canvas.defaultCursor = 'grabbing';
        canvas.selection = false;
        this.isDragging = true;
        canvas.setViewportTransform(canvas.viewportTransform);
        canvas.requestRenderAll();
    }

    /**
     * Disable panning on the canvas
     */
    disablePanning(tab: MapTab): void {
        if (!tab.canvas) return;

        const canvas = tab.canvas;
        canvas.setViewportTransform(canvas.viewportTransform!);
        canvas.defaultCursor = 'default';
        this.isDragging = false;
        canvas.selection = true;
    }

    /**
     * Zoom in on the canvas
     */
    zoomIn(tab: MapTab): void {
        if (!tab.canvas) return;

        const newZoom = Math.min(tab.zoomLevel + this.ZOOM_STEP, this.MAX_ZOOM);
        this.applyZoom(tab, newZoom);
    }

    /**
     * Zoom out on the canvas
     */
    zoomOut(tab: MapTab): void {
        if (!tab.canvas) return;

        const newZoom = Math.max(tab.zoomLevel - this.ZOOM_STEP, this.MIN_ZOOM);
        this.applyZoom(tab, newZoom);
    }

    /**
     * Reset zoom to fit content
     */
    resetZoom(tab: MapTab): void {
        if (!tab.canvas) return;

        const canvas = tab.canvas;

        // Reset the viewport transform
        canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);

        // Get the main image (should be the first object added to canvas)
        const image = canvas.getObjects().find(obj => obj.type === 'image');

        if (image) {
            const canvasWidth = canvas.getWidth();
            const canvasHeight = canvas.getHeight();

            // Get original image dimensions
            const imgWidth = (image as FabricImage).width || 0;
            const imgHeight = (image as FabricImage).height || 0;

            // Calculate zoom level to take 100% height and maintain aspect ratio
            const heightRatio = canvasHeight / imgHeight;
            const zoomRatio = heightRatio;

            // CENTERING FIX: Reset image to origin (0,0) with center origin
            // This matches the approach used in loadContent for consistent behavior
            image.set({
                left: 0,
                top: 0,
                originX: 'center',
                originY: 'center',
                scaleX: 1,
                scaleY: 1,
            });

            image.setCoords();

            // CENTERING FIX: Calculate transform to center the image in resetZoom
            // Translate image center from (0,0) to canvas center for perfect centering
            const offsetX = canvasWidth / 2;
            const offsetY = canvasHeight / 2;

            // Apply viewport transform directly for consistent cross-browser behavior
            // This ensures the reset operation centers the image the same way as initial load
            canvas.setViewportTransform([zoomRatio, 0, 0, zoomRatio, offsetX, offsetY]);

            // Update the tab's zoom level
            tab.zoomLevel = zoomRatio;

            canvas.requestRenderAll();

            // Update pins after reset
            if (this.pinManager) {
                this.pinManager.renderPins(tab);
            }
        } else {
            // Just reset to zoom level 1 if no image is found
            this.applyZoom(tab, 1);
        }
    }

    /**
     * Apply a specific zoom level
     */
    applyZoom(tab: MapTab, newZoom: number): void {
        if (!tab.canvas) return;

        const canvas = tab.canvas;
        const oldZoom = tab.zoomLevel;

        // Calculate center point - use viewport center
        const center = new Point(canvas.getWidth() / 2, canvas.getHeight() / 2);

        // Calculate the zoom ratio
        const zoomRatio = newZoom / oldZoom;

        // Apply zoom centered at the center point
        canvas.zoomToPoint(center, canvas.getZoom() * zoomRatio);

        // Update the tab's zoom level
        tab.zoomLevel = newZoom;

        // Ensure we stay within bounds
        tab.zoomLevel = Math.min(Math.max(this.MIN_ZOOM, tab.zoomLevel), this.MAX_ZOOM);

        canvas.requestRenderAll();

        if (this.pinManager) {
            // Re-render pins to adjust their positions after zoom
            this.pinManager.renderPins(tab);
        }
    }

    /**
     * Handle canvas click for adding pins - simplified implementation
     */
    setupPinMode(tab: MapTab, enabled: boolean): void {
        if (tab.canvas) {
            tab.pinModeEnabled = enabled;
            tab.canvas.defaultCursor = enabled ? 'crosshair' : 'default';
        }
    }

    /**
     * Clean up resources
     */
    dispose(tab: MapTab): void {
        // Cancel any pending animation frames
        if (this.pinchAnimationFrame) {
            cancelAnimationFrame(this.pinchAnimationFrame);
            this.pinchAnimationFrame = null;
        }

        // Clear long press timer
        this.clearLongPress();

        // Reset touch state
        this.isPinching = false;
        this.pendingPinchData = null;

        if (tab.canvas) {
            // Remove contextmenu event listeners to prevent memory leaks
            const canvasEl = tab.canvas.getElement();
            if (canvasEl) {
                canvasEl.removeEventListener('contextmenu', this.preventContextMenu);
            }

            tab.canvas.dispose();
            tab.canvas = undefined;
        }
    }

    /**
     * Prevent context menu handler - stored as class method for proper cleanup
     */
    private preventContextMenu = (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        return false;
    };
}
