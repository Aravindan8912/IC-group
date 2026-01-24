import { MapTab } from '../../models/types/map-tab.type';
import { CanvasStrategy } from './canvas-strategy';
import { ImageCanvasStrategy } from './image-canvas-strategy';
import { PdfCanvasStrategy } from './pdf-canvas-strategy';

/**
 * Factory for creating the appropriate canvas strategy
 * This follows the Factory Pattern to create concrete strategy implementations
 */
export class CanvasStrategyFactory {
    // Singleton instance
    private static instance: CanvasStrategyFactory;

    // Strategy instances (reused to avoid creating new instances)
    private readonly imageStrategy: ImageCanvasStrategy;
    private readonly pdfStrategy: PdfCanvasStrategy;

    private constructor() {
        // Initialize strategies
        this.imageStrategy = new ImageCanvasStrategy();
        this.pdfStrategy = new PdfCanvasStrategy();
    }

    /**
     * Get the singleton instance
     */
    public static getInstance(): CanvasStrategyFactory {
        if (!CanvasStrategyFactory.instance) {
            CanvasStrategyFactory.instance = new CanvasStrategyFactory();
        }
        return CanvasStrategyFactory.instance;
    }

    /**
     * Create a strategy based on the map tab properties
     */
    public createStrategy(tab: MapTab): CanvasStrategy {
        return tab.isPdf ? this.pdfStrategy : this.imageStrategy;
    }
}
