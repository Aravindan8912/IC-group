import { MapTab } from '../../models/types/map-tab.type';
import { PinType, MapPin } from '../../models/types/pin.type';
import { PinManager } from './pin-manager';

/**
 * Command for adding a pin to the canvas
 */
export class AddPinCommand {
    constructor(
        private tab: MapTab,
        private pinManager: PinManager,
        private x: number,
        private y: number,
        private pinType: PinType,
        private comments: string,
        private createdBy: number
    ) {}

    execute(): MapPin | null {
        if (!this.tab.canvas) return null;

        // Add the pin to the manager
        const pin = this.pinManager.addPin(this.tab.mapId, this.x, this.y, this.pinType, this.comments, this.createdBy);

        // Render all pins
        this.pinManager.renderPins(this.tab);

        return pin;
    }
}
