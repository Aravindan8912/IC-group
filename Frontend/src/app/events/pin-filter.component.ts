import { ChangeDetectorRef, Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
import { MapPin, PinType, PIN_TYPES } from '../models/types/pin.type';
import { MapTabManager } from './canvas/map-tab-manager';
import { Subject, takeUntil } from 'rxjs';
import { NzTreeNode } from 'ng-zorro-antd/tree';

@Component({
    selector: 'app-pin-filter',
    templateUrl: './pin-filter.component.html',
    styleUrls: ['./pin-filter.component.less'],
})
export class PinFilterComponent implements OnDestroy, OnChanges {
    @Input() eventId!: number;
    @Input() mapTabManager!: MapTabManager;
    mapId!: number | null;

    pinTreeNodes: NzTreeNode[] = [];
    allPinTypes: { type: PinType; label: string; color: string }[] = [];
    filterPinType: PinType | null = null;

    // Expose PinType enum to template
    PinType = PinType;

    // Modal state
    modalVisible = false;
    selectedPin: MapPin | null = null;
    selectedPinType: PinType | null = null;

    private destroy$ = new Subject<void>();

    constructor(private cdr: ChangeDetectorRef) {
        // Cache pin types to avoid repeated calculations in template
        this.allPinTypes = PIN_TYPES.map(pinTypeConfig => ({
            type: pinTypeConfig.type,
            label: pinTypeConfig.label,
            color: pinTypeConfig.color,
        })).sort((a, b) => a.label.localeCompare(b.label));
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['mapTabManager']) {
            this.setupPinUpdatedSubscription();
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    setupPinUpdatedSubscription(): void {
        // Subscribe to pin changes to refresh photo URLs when pins are updated
        if (this.mapTabManager && this.mapTabManager.pinManager && this.mapTabManager.pinManager.pinsChanged) {
            this.mapTabManager.pinManager.pinsChanged.pipe(takeUntil(this.destroy$)).subscribe(() => {
                // Trigger change detection to refresh photo URLs from updated pins
                this.cdr.detectChanges();
            });
        }
    }

    openPinModal(pinType: PinType | null = null): void {
        this.filterPinType = pinType;
        this.loadPins();
        this.modalVisible = true;
    }

    closePinModal(): void {
        this.modalVisible = false;
        this.selectedPin = null;
        this.selectedPinType = null;
        this.filterPinType = null;
    }

    loadPins(): void {
        this.selectedPin = null;
        this.selectedPinType = null;
        this.mapId = this.mapTabManager.getActiveTab()?.mapId || null;
        if (!this.mapTabManager || !this.mapId) {
            this.pinTreeNodes = [];
            return;
        }

        this.buildPinTreeNodes();
    }

    private buildPinTreeNodes(): void {
        const allPins = this.mapTabManager.pinManager.getPins(this.mapId!);
        const pinGroups = new Map<PinType, MapPin[]>();

        // Initialize groups for all possible pin types
        PIN_TYPES.forEach(pinTypeConfig => {
            pinGroups.set(pinTypeConfig.type, []);
        });

        // Sort pins into their respective groups
        allPins.forEach(pin => {
            const group = pinGroups.get(pin.pinType);
            if (group) {
                group.push(pin);
            }
        });

        // Build tree nodes directly
        const nodes: NzTreeNode[] = [];

        PIN_TYPES.filter(pinTypeConfig => {
            const pins = pinGroups.get(pinTypeConfig.type) || [];
            // If filterPinType is set, only show that specific pin type
            if (this.filterPinType && pinTypeConfig.type !== this.filterPinType) {
                return false;
            }
            return pins.length > 0; // Only show pin types that have pins
        })
            .sort((a, b) => a.label.localeCompare(b.label))
            .forEach(pinTypeConfig => {
                const pins = pinGroups.get(pinTypeConfig.type) || [];

                // Create parent node for pin type - no icon, uses default folder expand/collapse
                const parentNode: NzTreeNode = new NzTreeNode({
                    title: `${pinTypeConfig.label} (${pins.length})`,
                    key: `type-${pinTypeConfig.type}`,
                    expanded: true,
                    isLeaf: false,
                    pinType: pinTypeConfig.type,
                });

                // Create child nodes for individual pins
                const childNodes = pins.map((pin, index) => {
                    const pinTypeInfo = PIN_TYPES.find(pt => pt.type === pin.pinType);
                    const pinColor = pinTypeInfo?.color || '#666';

                    return new NzTreeNode({
                        title: '', // Will be handled by template
                        key: `pin-${pin.id}`,
                        isLeaf: true,
                        pin: pin,
                        pinColor: pinColor,
                        pinIndex: index + 1,
                    });
                });

                parentNode.children = childNodes;
                nodes.push(parentNode);
            });

        this.pinTreeNodes = nodes;
    }

    toggleNode(node: any): void {
        node.isExpanded = !node.isExpanded;
    }

    selectPin(pin: MapPin): void {
        if (pin) {
            this.selectedPin = pin;
            this.selectedPinType = null; // Clear pin type selection when selecting individual pin
        }
    }

    selectPinType(pinType: PinType): void {
        if (pinType) {
            this.selectedPinType = pinType;
            this.selectedPin = null; // Clear individual pin selection when selecting pin type
        }
    }

    getPinTypeColor(pinType: PinType): string {
        const pinTypeConfig = PIN_TYPES.find(pt => pt.type === pinType);
        return pinTypeConfig?.color || '#666';
    }

    getPinTypeSvgPath(pinType: PinType): string {
        const pinTypeConfig = PIN_TYPES.find(pt => pt.type === pinType);
        return pinTypeConfig?.svgPath || 'assets/icons/map/pins/intelligence.svg';
    }

    getSelectedPhotoUrls(): Map<string, string[]> {
        const map = new Map<string, string[]>();

        if (this.selectedPin) {
            map.set(this.selectedPin.id, this.selectedPin.photoUrls || []);
            return map;
        }

        if (this.selectedPinType && this.mapTabManager && this.mapId) {
            // Get all pins of the selected type and map their photo URLs
            const pins = this.mapTabManager.pinManager.getPins(this.mapId).filter(pin => pin.pinType === this.selectedPinType);
            pins.forEach(pin => {
                if (pin.photoUrls && pin.photoUrls.length > 0) {
                    map.set(pin.id, pin.photoUrls);
                }
            });
        }

        return map;
    }

    getSelectedPinIds(): string[] | null {
        if (this.selectedPinType && this.mapTabManager && this.mapId) {
            // Get all pin IDs of the selected type
            return this.mapTabManager.pinManager
                .getPins(this.mapId)
                .filter(pin => pin.pinType === this.selectedPinType)
                .map(pin => pin.id);
        }
        return null;
    }

    getNoSelectionText(): string {
        return 'Select a pin or pin type from the left to view related chat messages';
    }

    getTotalPinCount(): number {
        if (!this.mapTabManager || !this.mapId) return 0;
        return this.mapTabManager.pinManager.getPins(this.mapId).length;
    }

    getPinDisplayTitle(pin: MapPin): string {
        if (!pin) return '';
        // Find the pin's index from the tree node data
        for (const parent of this.pinTreeNodes) {
            if (parent.children) {
                for (const child of parent.children) {
                    if (child.origin['pin']?.id === pin.id) {
                        const index = child.origin['pinIndex'] || 1;
                        return `Pin #${index}${pin.comments ? ' - ' + pin.comments.substring(0, 25) + '...' : ''}`;
                    }
                }
            }
        }
        return `Pin #1${pin.comments ? ' - ' + pin.comments.substring(0, 25) + '...' : ''}`;
    }
}
