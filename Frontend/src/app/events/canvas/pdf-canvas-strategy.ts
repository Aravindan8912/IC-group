import { FabricText } from 'fabric';
import * as pdfjsLib from 'pdfjs-dist';
import { MapTab } from '../../models/types/map-tab.type';
import { ImageCanvasStrategy } from './image-canvas-strategy';

/**
 * Strategy implementation for PDF documents that extends the image strategy
 */
export class PdfCanvasStrategy extends ImageCanvasStrategy {
    /**
     * Load PDF content into the canvas
     * This overrides the base loadContent method to handle PDF-specific processing
     */
    override async loadContent(tab: MapTab): Promise<void> {
        if (!tab.canvas) return;

        const canvas = tab.canvas;
        const canvasWidth = canvas.getWidth();
        const canvasHeight = canvas.getHeight();

        try {
            // Set PDF.js worker source
            pdfjsLib.GlobalWorkerOptions.workerSrc = '/assets/pdfjs/pdf.worker.min.js';

            // Load the PDF
            const loadingTask = pdfjsLib.getDocument(decodeURIComponent(tab.pdfUrl));
            const pdf = await loadingTask.promise;

            // Get the first page
            const page = await pdf.getPage(1);

            // Get original PDF size at scale 1.0
            const viewport = page.getViewport({ scale: 1.0 });

            // Create a temporary canvas for rendering the PDF page with high resolution
            const tempCanvas = document.createElement('canvas');

            // Use a higher pixel density for better quality
            const pixelRatio = window.devicePixelRatio || 2;
            tempCanvas.width = viewport.width * pixelRatio;
            tempCanvas.height = viewport.height * pixelRatio;
            tempCanvas.style.width = `${viewport.width}px`;
            tempCanvas.style.height = `${viewport.height}px`;

            const context = tempCanvas.getContext('2d');
            if (!context) {
                throw new Error('Could not get canvas context');
            }

            // Scale the context to ensure higher quality rendering
            context.scale(pixelRatio, pixelRatio);

            // Render the PDF page to the temporary canvas at 1.0 scale with better quality
            await page.render({
                canvasContext: context,
                viewport: viewport,
                intent: 'display',
            }).promise;

            // Convert the rendered PDF to a data URL
            const imageUrl = tempCanvas.toDataURL();

            // Store it in the tab for the base class to use
            tab.imageUrl = imageUrl;

            // Call the base class implementation to load the image content
            await super.loadContent(tab);
        } catch (error) {
            // Error loading PDF - handled silently

            // Show error message on canvas
            const text = new FabricText('Error loading PDF', {
                left: canvasWidth / 2,
                top: canvasHeight / 2,
                originX: 'center',
                originY: 'center',
                fill: '#d32f2f',
                fontSize: 20,
            });

            canvas.add(text);
            canvas.renderAll();

            // Mark as loaded even if there was an error
            tab.imageLoaded = true;
        }
    }
}
