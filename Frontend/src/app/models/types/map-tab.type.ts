import { Canvas, FabricObject } from 'fabric';
import { MapPin } from './pin.type';

export interface MapTab {
    mapId: number;
    name: string;
    isPdf: boolean;
    pdfUrl: string;
    imageUrl: string;
    pins: MapPin[];
    canvas?: Canvas;
    active: boolean;
    imageLoaded: boolean;
    zoomLevel: number;
    lastPostX?: number;
    lastPostY?: number;
    pinModeEnabled?: boolean;
}

// Extend the Fabric types with our custom properties
export interface PinData {
    pinId: string;
    comments: string;
    type: string;
    isTrail: boolean;
    overlappingCount?: number; // Number of pins at this location (for visual indicator)
}

// Helper type for fabric objects with custom data
export type FabricObjectWithPin = FabricObject & { customData?: PinData };
