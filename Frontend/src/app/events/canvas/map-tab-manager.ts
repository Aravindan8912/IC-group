import { EventEmitter } from '@angular/core';
import { Map } from '../../models/map';
import { MapTab } from '../../models/types/map-tab.type';
import { CanvasStrategyFactory } from './canvas-strategy-factory';
import { InitCanvasCommand, TogglePinModeCommand } from './canvas-command';
import { PinManager } from './pin-manager';
import { Store } from '@ngxs/store';

/**
 * Manager for map tabs - handles all tab operations
 * This follows the Facade Pattern to simplify the interface
 */
export class MapTabManager {
    private tabs: MapTab[] = [];
    private canvasMap: { [key: number]: HTMLCanvasElement } = {};
    pinManager: PinManager;

    // Event emitters for external components to listen
    public tabsChanged = new EventEmitter<MapTab[]>();
    public tabActivated = new EventEmitter<MapTab>();

    constructor(store: Store) {
        // Initialize pin manager
        this.pinManager = new PinManager(store);
    }

    /**
     * Get all tabs
     */
    getTabs(): MapTab[] {
        return this.tabs;
    }

    /**
     * Create a new map tab object
     */
    private createMapTab(mapId: number, name: string, isPdf: boolean, url: string, active = true): MapTab {
        return {
            mapId,
            name,
            isPdf,
            pdfUrl: url,
            imageUrl: url,
            active,
            imageLoaded: false,
            zoomLevel: 1,
            pins: [],
        };
    }

    /**
     * Add a new map tab
     */
    addTab(map: Map, fileUrl: string, fileExtension: string): void {
        // Check if map already exists in tabs
        const existingTab = this.tabs.find(tab => tab.mapId === map.id);
        if (existingTab) {
            this.activateTab(this.tabs.indexOf(existingTab));
            return;
        }

        // Set all tabs to inactive
        this.tabs.forEach(tab => (tab.active = false));

        // Prepare URL for PDF or image
        const s3SignedUrl = fileExtension === 'pdf' ? encodeURIComponent(fileUrl) : fileUrl;

        // Create new tab
        const newTab = this.createMapTab(map.id, map.name, fileExtension === 'pdf', s3SignedUrl, true);
        this.pinManager.registerMapTab(newTab);

        // Set initial states
        newTab.imageLoaded = false;
        newTab.zoomLevel = 1;
        newTab.pinModeEnabled = false;
        newTab.pins = [];

        // Add to tabs array
        this.tabs.push(newTab);
        this.tabsChanged.emit(this.tabs);
        this.tabActivated.emit(newTab);

        // Initialize canvas on next tick after the DOM is updated
        setTimeout(() => {
            this.initializeCanvas(newTab);
        }, 100);
    }

    /**
     * Add a tab from a remote source (e.g., WebSocket)
     */
    addTabFromRemote(mapTab: MapTab): void {
        // Check if map already exists in tabs
        const existingTab = this.tabs.find(tab => tab.mapId === mapTab.mapId);
        if (existingTab) {
            return; // Tab already exists
        }

        // Register with pin manager
        this.pinManager.registerMapTab(mapTab);

        // Add to tabs array (keep current active state)
        this.tabs.push(mapTab);
        this.tabsChanged.emit(this.tabs);

        // Initialize canvas on next tick after the DOM is updated
        setTimeout(() => {
            this.initializeCanvas(mapTab);
        }, 100);
    }

    /**
     * Activate a specific tab
     */
    activateTab(index: number): void {
        if (index < 0 || index >= this.tabs.length) return;

        this.tabs.forEach(tab => (tab.active = false));
        this.tabs[index].active = true;
        this.tabsChanged.emit(this.tabs);
        this.tabActivated.emit(this.tabs[index]);

        // Resize the newly active tab's canvas to fit its container
        setTimeout(() => {
            this.resizeActiveTabCanvas();
        }, 50);
    }

    /**
     * Remove a tab
     */
    removeTab(index: number): void {
        if (index < 0 || index >= this.tabs.length) return;

        const removedTab = this.tabs[index];

        // Clean up canvas
        if (removedTab.canvas) {
            const strategy = CanvasStrategyFactory.getInstance().createStrategy(removedTab);
            strategy.dispose(removedTab);
        }

        // Clean up pins
        this.pinManager.clearPins(removedTab.mapId);
        this.pinManager.unregisterMapTab(removedTab.mapId);

        // Remove tab
        this.tabs.splice(index, 1);

        // Activate another tab if needed
        if (this.tabs.length > 0 && !this.tabs.some(tab => tab.active)) {
            this.tabs[0].active = true;
        }

        this.tabsChanged.emit(this.tabs);
    }

    /**
     * Get the active tab
     */
    getActiveTab(): MapTab | undefined {
        return this.tabs.find(tab => tab.active);
    }

    /**
     * Public method to resize the active canvas (used by external components)
     */
    resizeActiveCanvas(): void {
        this.resizeActiveTabCanvas();
    }

    /**
     * Resize all tabs' canvases to match their container dimensions
     */
    resizeAllCanvases(): void {
        this.tabs.forEach(tab => {
            if (tab.canvas) {
                const canvasElement = document.getElementById(`canvas-${tab.mapId}`) as HTMLCanvasElement;
                if (canvasElement) {
                    const parentContainer = canvasElement.closest('.h-full.w-full.relative') as HTMLElement;
                    if (parentContainer) {
                        const newWidth = parentContainer.clientWidth;
                        const newHeight = parentContainer.clientHeight;

                        if (newWidth > 0 && newHeight > 0 && (tab.canvas.getWidth() !== newWidth || tab.canvas.getHeight() !== newHeight)) {
                            this.resizeCanvasAndRepositionContent(tab, newWidth, newHeight, canvasElement);
                        }
                    }
                }
            }
        });
    }

    /**
     * Resize the active tab's canvas to match its container dimensions
     */
    private resizeActiveTabCanvas(): void {
        const activeTab = this.getActiveTab();
        if (activeTab && activeTab.canvas) {
            const canvasElement = document.getElementById(`canvas-${activeTab.mapId}`) as HTMLCanvasElement;
            if (canvasElement) {
                // Get the parent container (the div with class="h-full w-full relative")
                const parentContainer = canvasElement.closest('.h-full.w-full.relative') as HTMLElement;
                if (parentContainer) {
                    const newWidth = parentContainer.clientWidth;
                    const newHeight = parentContainer.clientHeight;

                    // Only resize if dimensions are valid and different
                    if (
                        newWidth > 0 &&
                        newHeight > 0 &&
                        (activeTab.canvas.getWidth() !== newWidth || activeTab.canvas.getHeight() !== newHeight)
                    ) {
                        this.resizeCanvasAndRepositionContent(activeTab, newWidth, newHeight, canvasElement);
                    }
                }
            }
        }
    }

    /**
     * Resize a single tab's canvas and reposition its content
     */
    private resizeCanvasAndRepositionContent(tab: MapTab, newWidth: number, newHeight: number, canvasElement: HTMLCanvasElement): void {
        if (!tab.canvas) return;

        // Resize the Fabric.js canvas
        tab.canvas.setWidth(newWidth);
        tab.canvas.setHeight(newHeight);

        // Also resize the Fabric.js wrapper container
        const fabricWrapper = canvasElement.parentElement;
        if (fabricWrapper && fabricWrapper.classList.contains('canvas-container')) {
            fabricWrapper.style.width = `${newWidth}px`;
            fabricWrapper.style.height = `${newHeight}px`;
        }

        // Reposition and re-zoom content if image is loaded
        if (tab.imageLoaded) {
            const strategy = CanvasStrategyFactory.getInstance().createStrategy(tab);
            strategy.resetZoom(tab);
        }

        // Re-render pins if pin manager is available
        if (this.pinManager) {
            this.pinManager.renderPins(tab);
        }

        // Force a re-render
        tab.canvas.renderAll();
    }

    /**
     * Initialize canvas for a tab
     */
    private initializeCanvas(tab: MapTab): void {
        const canvasEl = document.getElementById(`canvas-${tab.mapId}`) as HTMLCanvasElement;
        if (!canvasEl) return;

        // Store canvas element reference
        this.canvasMap[tab.mapId] = canvasEl;

        // Create and execute initialize command
        const initCommand = new InitCanvasCommand(tab, canvasEl, this.pinManager);
        initCommand.execute();
    }

    /**
     * Toggle pin mode for a tab
     */
    togglePinMode(tab: MapTab, enabled: boolean): void {
        if (!tab.canvas) return;

        const command = new TogglePinModeCommand(tab, enabled);
        command.execute();
    }

    /**
     * Get the pin manager
     */
    getPinManager(): PinManager {
        return this.pinManager;
    }

    /**
     * Clean up all resources
     */
    dispose(): void {
        // Clean up all canvases
        this.tabs.forEach(tab => {
            if (tab.canvas) {
                const strategy = CanvasStrategyFactory.getInstance().createStrategy(tab);
                strategy.dispose(tab);
            }

            // Clean up pins
            this.pinManager.clearPins(tab.mapId);
        });

        this.tabs = [];
        this.canvasMap = {};
    }
}
