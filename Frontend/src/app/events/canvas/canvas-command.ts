import { MapTab } from '../../models/types/map-tab.type';
import { CanvasStrategyFactory } from './canvas-strategy-factory';
import { PinManager } from './pin-manager';

/**
 * Command interface for canvas operations
 * This follows the Command Pattern to encapsulate operations
 */
export interface CanvasCommand {
    execute(): void;
}

/**
 * Command for zooming in
 */
export class ZoomInCommand implements CanvasCommand {
    constructor(private tab: MapTab) {}

    execute(): void {
        const strategy = CanvasStrategyFactory.getInstance().createStrategy(this.tab);
        strategy.zoomIn(this.tab);
    }
}

/**
 * Command for zooming out
 */
export class ZoomOutCommand implements CanvasCommand {
    constructor(private tab: MapTab) {}

    execute(): void {
        const strategy = CanvasStrategyFactory.getInstance().createStrategy(this.tab);
        strategy.zoomOut(this.tab);
    }
}

/**
 * Command for resetting zoom
 */
export class ResetZoomCommand implements CanvasCommand {
    constructor(private tab: MapTab) {}

    execute(): void {
        const strategy = CanvasStrategyFactory.getInstance().createStrategy(this.tab);
        strategy.resetZoom(this.tab);
    }
}

/**
 * Command for initializing a canvas
 */
export class InitCanvasCommand implements CanvasCommand {
    constructor(
        private tab: MapTab,
        private canvasElement: HTMLCanvasElement,
        private pinManager?: PinManager
    ) {}

    execute(): void {
        const strategy = CanvasStrategyFactory.getInstance().createStrategy(this.tab);
        const canvas = strategy.initializeCanvas(this.tab, this.canvasElement, this.pinManager);
        this.tab.canvas = canvas;
        strategy.loadContent(this.tab);

        // Initialize pin mode flag
        this.tab.pinModeEnabled = false;
    }
}

/**
 * Command for toggling pin mode
 */
export class TogglePinModeCommand implements CanvasCommand {
    constructor(
        private tab: MapTab,
        private enabled: boolean
    ) {}

    execute(): void {
        const strategy = CanvasStrategyFactory.getInstance().createStrategy(this.tab);
        strategy.setupPinMode(this.tab, this.enabled);
    }
}
