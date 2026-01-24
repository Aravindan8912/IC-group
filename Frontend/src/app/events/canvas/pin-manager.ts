import { EventEmitter } from '@angular/core';
import { Canvas, Group, TPointerEventInfo, FabricImage, Circle, FabricText, Line, Triangle } from 'fabric';
import { v4 as uuidv4 } from 'uuid';
import { FabricObjectWithPin, MapTab } from '../../models/types/map-tab.type';
import { MapPin, PinType, PIN_TYPES } from '../../models/types/pin.type';
import { CoordinateConverter } from './coordinate-converter';
import { Store } from '@ngxs/store';
import { ChatState } from '../chat/chat.state';
import { ChatMessage } from '../../models/chat';

/**
 * Manages pins on the canvas
 */
export class PinManager {
    constructor(private store: Store) {
        // Initialize pins collection
    }
    mapTabs: MapTab[] = [];
    private updateTimers: Map<string, any> = new Map();
    private isRendering = false;
    private isProgrammaticSelection = false; // Flag to prevent event loops

    // Event emitters
    public pinsChanged = new EventEmitter<{ mapId: number; pins: MapPin[] }>();

    /**
     * Register a map tab with the pin manager
     */
    registerMapTab(mapTab: MapTab): void {
        const existingIndex = this.mapTabs.findIndex(tab => tab.mapId === mapTab.mapId);
        if (existingIndex >= 0) {
            this.mapTabs[existingIndex] = mapTab;
        } else {
            this.mapTabs.push(mapTab);
        }
    }

    /**
     * Get all pins for a map tab
     */
    getPins(mapId: number): MapPin[] {
        const mapTab = this.mapTabs.find(tab => tab.mapId === mapId);
        return mapTab?.pins || [];
    }

    /**
     * Add a pin to the map
     */
    addPin(mapId: number, x: number, y: number, pinType: PinType, comments: string, createdBy: number): MapPin {
        const mapTab = this.mapTabs.find(tab => tab.mapId === mapId);
        if (!mapTab) {
            throw new Error(`MapTab with id ${mapId} not found`);
        }

        // Convert canvas coordinates to relative coordinates
        const { relativeX, relativeY, originalWidth, originalHeight } = CoordinateConverter.convertCanvasToRelative(mapTab, x, y);

        const pin: MapPin = {
            id: uuidv4(),
            mapId,
            pinType,
            comments,
            photoUrls: [],
            createdBy: createdBy,
            createdAt: new Date(),
            canvasX: x,
            canvasY: y,
            relativeX,
            relativeY,
            originalWidth,
            originalHeight,
            previousLocations: [
                {
                    canvasX: x,
                    canvasY: y,
                    relativeX,
                    relativeY,
                    timestamp: new Date(),
                },
            ],
        };

        mapTab.pins.push(pin);
        this.pinsChanged.emit({ mapId, pins: mapTab.pins });
        return pin;
    }

    /**
     * Add a pin from a remote source (e.g., WebSocket)
     */
    addPinFromRemote(mapId: number, pin: MapPin): void {
        const mapTab = this.mapTabs.find(tab => tab.mapId === mapId);
        if (!mapTab) {
            return;
        }

        // Check if pin already exists
        if (!mapTab.pins.some(p => p.id === pin.id)) {
            mapTab.pins.push(pin);
            this.pinsChanged.emit({ mapId, pins: mapTab.pins });
        }
    }

    /**
     * Remove a pin from the map
     */
    removePin(mapId: number, pinId: string): void {
        const mapTab = this.mapTabs.find(tab => tab.mapId === mapId);
        if (!mapTab) return;

        mapTab.pins = mapTab.pins.filter(p => p.id !== pinId);
        this.pinsChanged.emit({ mapId, pins: mapTab.pins });
    }

    /**
     * Update a pin's position after canvas transformations
     */
    updatePinPosition(pin: MapPin, canvasX: number, canvasY: number, skipSocketUpdate = false): void {
        // Skip position history updates during rendering to prevent duplicates from canvas events
        if (this.isRendering) {
            return;
        }

        // Always update current position immediately for UI responsiveness
        pin.canvasX = canvasX;
        pin.canvasY = canvasY;

        // Also update relative coordinates immediately
        const mapTab = this.mapTabs.find(tab => tab.mapId === pin.mapId);
        if (mapTab) {
            const { relativeX, relativeY } = CoordinateConverter.convertCanvasToRelative(mapTab, canvasX, canvasY);
            pin.relativeX = relativeX;
            pin.relativeY = relativeY;
        }

        // Clear any existing timer for this pin
        const existingTimer = this.updateTimers.get(pin.id);
        if (existingTimer) {
            clearTimeout(existingTimer);
        }

        // Debounce the position update and socket notification to prevent rapid consecutive updates
        const timer = setTimeout(() => {
            this.performPinPositionUpdate(pin, canvasX, canvasY);

            // Only emit the socket update event if not skipped (for remote updates)
            if (!skipSocketUpdate) {
                // Emit pin position updated event for socket update
                const customEvent = new CustomEvent('pin-position-updated', {
                    detail: {
                        mapId: pin.mapId,
                        pin: pin,
                    },
                });
                document.dispatchEvent(customEvent);
            }

            this.updateTimers.delete(pin.id);
        }, 100); // 100ms debounce

        this.updateTimers.set(pin.id, timer);
    }

    private performPinPositionUpdate(pin: MapPin, canvasX: number, canvasY: number): void {
        // Store the current location in the previous locations array before updating
        if (pin.canvasX !== undefined && pin.canvasY !== undefined) {
            // Initialize previousLocations array if it doesn't exist
            if (!pin.previousLocations) {
                pin.previousLocations = [];
            }

            // Check for duplicates - only add if position has actually changed
            const currentLocation = {
                canvasX: pin.canvasX,
                canvasY: pin.canvasY,
                relativeX: pin.relativeX,
                relativeY: pin.relativeY,
                timestamp: new Date(),
            };

            // Check if this exact position already exists in the entire array (not just last entry)
            const positionThreshold = 1; // 1 pixel threshold for position changes
            const isDuplicate = pin.previousLocations.some(existingLocation => {
                const canvasXDiff = Math.abs(existingLocation.canvasX - currentLocation.canvasX);
                const canvasYDiff = Math.abs(existingLocation.canvasY - currentLocation.canvasY);
                const relativeXDiff =
                    existingLocation.relativeX !== undefined && currentLocation.relativeX !== undefined
                        ? Math.abs(existingLocation.relativeX - currentLocation.relativeX)
                        : 0;
                const relativeYDiff =
                    existingLocation.relativeY !== undefined && currentLocation.relativeY !== undefined
                        ? Math.abs(existingLocation.relativeY - currentLocation.relativeY)
                        : 0;

                return (
                    canvasXDiff <= positionThreshold && canvasYDiff <= positionThreshold && relativeXDiff <= 0.001 && relativeYDiff <= 0.001
                );
            });

            if (!isDuplicate) {
                pin.previousLocations.push(currentLocation);
            }
        }
    }

    updatePinRemote(pin: MapPin): void {
        const mapTab = this.mapTabs.find(tab => tab.mapId === pin.mapId);
        if (!mapTab) return;
        const existingPinIndex = mapTab.pins.findIndex(p => p.id === pin.id);
        if (existingPinIndex >= 0) {
            // Update existing pin - this replaces all data from remote including previousLocations
            mapTab.pins[existingPinIndex] = pin;
            this.pinsChanged.emit({ mapId: pin.mapId, pins: mapTab.pins });
        }
    }

    /**
     * Get a specific pin by ID
     */
    getPin(mapId: number, pinId: string): MapPin | undefined {
        const mapTab = this.mapTabs.find(tab => tab.mapId === mapId);
        if (!mapTab) return undefined;
        return mapTab.pins.find(pin => pin.id === pinId);
    }

    /**
     * Update pin comments
     */
    updatePin(mapId: number, pinId: string, pinType: PinType, photoUrls: string[], comments: string): void {
        const pin = this.getPin(mapId, pinId);
        if (pin) {
            pin.comments = comments;
            pin.pinType = pinType;
            pin.photoUrls = photoUrls;
            // Re-render the specific tab to update the display
            const mapTab = this.mapTabs.find(tab => tab.mapId === mapId);
            if (mapTab) {
                this.renderPins(mapTab);
            }
        }
    }

    /**
     * Render all pins for a map tab
     */
    renderPins(tab: MapTab): void {
        if (!tab.canvas) return;

        this.isRendering = true;

        // First remove existing pins and trails from canvas
        const canvas = tab.canvas;
        const existingPinObjects = canvas.getObjects().filter(obj => {
            try {
                // Cast to our custom type and check for pinId or trail marker
                const pinObj = obj as FabricObjectWithPin;
                // Try accessing customData safely
                return (
                    pinObj &&
                    typeof pinObj === 'object' &&
                    pinObj.customData &&
                    typeof pinObj.customData === 'object' &&
                    (pinObj.customData.pinId || pinObj.customData.isTrail)
                );
            } catch (e) {
                // Error checking pin object - handled silently
                return false;
            }
        });

        existingPinObjects.forEach(obj => {
            canvas.remove(obj);
        });

        // Add pins for this tab
        const pins = this.getPins(tab.mapId);

        // Group pins by location to detect overlaps
        const pinsByLocation = this.groupPinsByLocation(pins);

        // First render trails for all pins (wait for completion)
        const trailPromises = pins.map(pin => this.renderPinTrail(canvas, pin));

        Promise.all(trailPromises)
            .then(() => {
                // Then render the pins themselves (so they appear on top of trails)
                const renderPromises = pins.map((pin, index) => {
                    // Look up the pin group using the pin's ID
                    const pinsAtLocation = pinsByLocation.get(pin.id) || [];
                    const isLastPinAtLocation = pinsAtLocation[pinsAtLocation.length - 1]?.id === pin.id;

                    // Only show badge on the last (frontmost) pin at this location
                    const showBadge = isLastPinAtLocation && pinsAtLocation.length > 1;
                    const badgeCount = showBadge ? pinsAtLocation.length : 0;

                    return this.renderPin(canvas, pin, badgeCount);
                });
                return Promise.all(renderPromises);
            })
            .then(() => {
                canvas.requestRenderAll();
                this.isRendering = false;
            })
            .catch(error => {
                console.error(`[RENDER] Error rendering pins for tab ${tab.mapId}:`, error);
                this.isRendering = false;
            });
    }

    /**
     * Get all pins at the same location as the target pin
     * Used for context menu grouping and pin selection
     * Uses the same grouping algorithm as groupPinsByLocation() to ensure consistency
     */
    getPinsAtLocation(mapId: number, targetPin: MapPin): MapPin[] {
        const allPins = this.getPins(mapId);

        // Use the same grouping logic as groupPinsByLocation() to ensure consistency
        // This ensures the context menu shows exactly the pins that were grouped together for the badge
        const pinsByLocation = this.groupPinsByLocation(allPins);

        // Look up the group that the target pin belongs to
        const pinsAtLocation = pinsByLocation.get(targetPin.id);

        return pinsAtLocation && pinsAtLocation.length > 0 ? pinsAtLocation : [targetPin];
    }

    /**
     * Group pins by their location to detect overlapping pins
     */
    private groupPinsByLocation(pins: MapPin[]): Map<string, MapPin[]> {
        const locationGroups: MapPin[][] = [];
        const threshold = 40; // pixels - pins within this distance are considered overlapping

        pins.forEach(pin => {
            // Find an existing group that this pin belongs to
            let foundGroup = false;

            for (const group of locationGroups) {
                // Check distance to first pin in group
                const firstPin = group[0];
                const distance = Math.sqrt(
                    Math.pow((pin.canvasX || 0) - (firstPin.canvasX || 0), 2) + Math.pow((pin.canvasY || 0) - (firstPin.canvasY || 0), 2)
                );

                if (distance < threshold) {
                    group.push(pin);
                    foundGroup = true;
                    break;
                }
            }

            // If no group found, create a new one
            if (!foundGroup) {
                locationGroups.push([pin]);
            }
        });

        // Convert to Map using pin ID as the key for all pins in the group
        // This ensures we can look up any pin and find its group
        const locationMap = new Map<string, MapPin[]>();
        locationGroups.forEach(group => {
            if (group.length > 0) {
                // Store the group for each pin ID in the group
                group.forEach(pin => {
                    locationMap.set(pin.id, group);
                });
            }
        });

        return locationMap;
    }

    /**
     * Render a trail with lines and arrows for a pin based on its previous locations
     */
    private async renderPinTrail(canvas: Canvas, pin: MapPin): Promise<void> {
        if (!pin.previousLocations || pin.previousLocations.length === 0) {
            return;
        }

        // Sort previous locations by timestamp to ensure correct order
        const sortedLocations = [...pin.previousLocations].sort((a, b) => {
            const aTime = a.timestamp instanceof Date ? a.timestamp.getTime() : new Date(a.timestamp).getTime();
            const bTime = b.timestamp instanceof Date ? b.timestamp.getTime() : new Date(b.timestamp).getTime();
            return aTime - bTime;
        });

        // Add current position to the end for a complete trail
        const currentPosition = {
            canvasX: pin.canvasX || 0,
            canvasY: pin.canvasY || 0,
            relativeX: pin.relativeX,
            relativeY: pin.relativeY,
            timestamp: new Date(),
        };

        const allPositions = [...sortedLocations, currentPosition];

        // Get pin color based on pin type
        const pinConfig = PIN_TYPES.find(p => p.type === pin.pinType) || PIN_TYPES[0];
        const trailColor = pinConfig.color || '#FF4444';

        // Get current canvas zoom level for line sizing
        const zoomLevel = canvas.getZoom();
        const inverseScale = Math.min(2, Math.max(0.5, 1 / Math.sqrt(zoomLevel)));

        // Draw lines and arrows between consecutive positions
        for (let i = 0; i < allPositions.length - 1; i++) {
            const fromPos = allPositions[i];
            const toPos = allPositions[i + 1];

            // Convert relative coordinates to current canvas coordinates if needed
            const fromCanvas =
                fromPos.relativeX !== undefined && fromPos.relativeY !== undefined
                    ? CoordinateConverter.convertRelativeToCanvas(canvas, {
                          relativeX: fromPos.relativeX,
                          relativeY: fromPos.relativeY,
                          originalWidth: pin.originalWidth,
                          originalHeight: pin.originalHeight,
                      } as MapPin)
                    : { x: fromPos.canvasX, y: fromPos.canvasY };

            const toCanvas =
                toPos.relativeX !== undefined && toPos.relativeY !== undefined
                    ? CoordinateConverter.convertRelativeToCanvas(canvas, {
                          relativeX: toPos.relativeX,
                          relativeY: toPos.relativeY,
                          originalWidth: pin.originalWidth,
                          originalHeight: pin.originalHeight,
                      } as MapPin)
                    : { x: toPos.canvasX, y: toPos.canvasY };

            // Calculate distance and direction between points
            const dx = toCanvas.x - fromCanvas.x;
            const dy = toCanvas.y - fromCanvas.y;
            const angle = Math.atan2(dy, dx);

            // Draw line between points
            const line = new Line([fromCanvas.x, fromCanvas.y, toCanvas.x, toCanvas.y], {
                stroke: trailColor,
                strokeWidth: 2 * inverseScale,
                opacity: 0.6,
                selectable: false,
                evented: false,
            }) as any;

            line.customData = {
                isTrail: true,
                pinId: pin.id,
                comments: '',
                type: 'trail-line',
            };

            canvas.add(line);

            // Add arrow at the middle of the line to show direction
            const midX = (fromCanvas.x + toCanvas.x) / 2;
            const midY = (fromCanvas.y + toCanvas.y) / 2;
            const arrowSize = 10 * inverseScale;
            const arrow = new Triangle({
                left: midX,
                top: midY,
                originX: 'center',
                originY: 'center',
                width: arrowSize,
                height: arrowSize,
                fill: trailColor,
                angle: (angle * 180) / Math.PI + 90,
                opacity: 0.6,
                selectable: false,
                evented: false,
            }) as any;

            arrow.customData = {
                isTrail: true,
                pinId: pin.id,
                comments: '',
                type: 'trail-arrow',
            };

            canvas.add(arrow);
        }
    }

    /**
     * Render a single pin on the canvas
     * @param badgeCount - If > 0, displays a badge with this count. Used for overlapping pins.
     */
    private async renderPin(canvas: Canvas, pin: MapPin, badgeCount = 0): Promise<void> {
        const pinConfig = PIN_TYPES.find(p => p.type === pin.pinType) || PIN_TYPES[0];

        // Convert relative coordinates to current canvas coordinates
        const { x: canvasX, y: canvasY } = CoordinateConverter.convertRelativeToCanvas(canvas, pin);

        const svgImage = await FabricImage.fromURL(pinConfig.svgPath);

        // Get current canvas zoom level to apply inverse scaling
        const zoomLevel = canvas.getZoom();
        // Calculate inverse scale with bounds to keep icons reasonably sized at all zoom levels
        // At zoom 1: scale = 1, at zoom 14: scale ≈ 0.12, at zoom 0.14: scale = 2
        const inverseScale = Math.min(2, Math.max(0.1, 1 / Math.sqrt(zoomLevel)));

        // Scale the SVG to desired size and position it to overlay the circle
        // Apply inverse scaling to maintain constant size regardless of canvas zoom
        svgImage.set({
            left: 0,
            top: 0,
            width: 100,
            height: 100,
            scaleX: 0.4 * inverseScale, // Scale down to 60% of original size
            scaleY: 0.4 * inverseScale, // Scale down to 60% of original size
            originX: 'center',
            originY: 'center',
            hasControls: false,
            selectable: false,
        });

        const groupItems: any[] = [svgImage];

        // Add badge if badgeCount is provided (indicating multiple pins at this location)
        if (badgeCount > 0) {
            const badgeSize = 15 * inverseScale;
            const badgeOffset = 15 * inverseScale;

            // Badge background circle
            const badge = new Circle({
                left: badgeOffset,
                top: -badgeOffset,
                radius: badgeSize,
                fill: '#ff4444',
                stroke: '#ffffff',
                strokeWidth: 2 * inverseScale,
                originX: 'center',
                originY: 'center',
                selectable: false,
                evented: false,
            });

            // Badge text showing count
            const badgeText = new FabricText(badgeCount.toString(), {
                left: badgeOffset,
                top: -badgeOffset,
                fontSize: 12 * inverseScale,
                fill: '#ffffff',
                fontWeight: 'bold',
                fontFamily: 'Arial, sans-serif',
                originX: 'center',
                originY: 'center',
                selectable: false,
                evented: false,
            });

            groupItems.push(badge, badgeText);
        }

        // Group the SVG and badge
        const pinGroup = new Group(groupItems, {
            // Use calculated canvas coordinates based on relative position
            left: canvasX,
            top: canvasY,
            width: 50,
            height: 50,
            originX: 'center',
            originY: 'center',
            hasControls: false,
            hasBorders: false,
            lockRotation: true,
            lockScalingX: true,
            lockScalingY: true,
            lockSkewingX: true,
            lockSkewingY: true,
            selectable: true,
            draggable: true,
            hoverCursor: 'pointer',
        }) as FabricObjectWithPin;

        // Store pin data in our custom property
        pinGroup.customData = {
            pinId: pin.id,
            comments: pin.comments,
            type: pinConfig.label,
            isTrail: false, // Not a trail marker
            overlappingCount: badgeCount, // Store for potential future use
        };

        // Add pin to canvas
        canvas.add(pinGroup as any);

        // Add selection event handler to scale pin when selected
        pinGroup.on('selected', () => {
            this.scalePinOnSelect(pinGroup, inverseScale, true);
            canvas.requestRenderAll();
        });

        // Add deselection event handler to restore pin size
        pinGroup.on('deselected', () => {
            this.scalePinOnSelect(pinGroup, inverseScale, false);
            canvas.requestRenderAll();
        });

        // We handle double-click in the canvas strategy now
        pinGroup.on('mousedown', (e: TPointerEventInfo<any>) => {
            if (e && e.target && (e.target as FabricObjectWithPin).customData) {
                const evt = e.e as MouseEvent | TouchEvent;
                // Check for right-click (button 2) - only for mouse events
                if ('button' in evt && evt.button === 2) {
                    // More aggressive event prevention for Chrome on Windows
                    if (e.e) {
                        e.e.preventDefault();
                        e.e.stopPropagation();
                        e.e.stopImmediatePropagation();
                    }
                    evt.preventDefault();
                    evt.stopPropagation();
                    return false;
                }
                // propagate the event to the parent group for left clicks
                return;
            }
            // Prevent event from bubbling up
            if (e && e.e) {
                e.e.stopPropagation();
            }

            // Return false to prevent other handlers
            return false;
        });

        pinGroup.on('mouseover', (e: TPointerEventInfo<any>) => {
            if (e && e.target && (e.target as FabricObjectWithPin).customData) {
                const customData = (e.target as FabricObjectWithPin).customData || { pinId: '', comments: '' };

                // Remove all existing tooltips from canvas
                const existingTooltips = canvas.getObjects().filter((obj: any) => obj.id && obj.id.startsWith('marker-tooltip-'));
                existingTooltips.forEach(tooltip => {
                    canvas.remove(tooltip);
                });

                // Build tooltip content combining comments and chat messages
                let tooltipContent = '';

                if (customData.comments.trim() !== '') {
                    tooltipContent = customData.comments.replace(/\n/g, ' ');
                }

                // Add chat messages to tooltip
                const chatMessages = this.getChatMessagesForTooltip(customData.pinId);
                const hasMoreIndicator = chatMessages.includes('+') && chatMessages.includes(' more');
                if (chatMessages) {
                    tooltipContent += chatMessages;
                }

                if (tooltipContent.trim() !== '') {
                    const pinBounds = pinGroup.getBoundingRect();

                    // Truncate content to fit within desired width
                    const maxCharsPerLine = 40; // Approximate characters per line for width ~200px
                    const baseMaxLines = 6;
                    // Reserve space for "+X more" indicator if it exists
                    const effectiveMaxLines = hasMoreIndicator ? baseMaxLines - 1 : baseMaxLines;
                    let truncatedContent = tooltipContent;

                    // Split into words and rebuild with line breaks
                    const words = tooltipContent.split(' ');
                    const lines: string[] = [];
                    let currentLine = '';

                    let moreIndicatorLine = '';

                    for (let i = 0; i < words.length; i++) {
                        const word = words[i];

                        // Extract the "+X more" line if it exists
                        if (word.startsWith('+') && i < words.length - 1 && words[i + 1] === 'more') {
                            moreIndicatorLine = `${word} ${words[i + 1]}`;
                            break; // Stop processing at "+X more"
                        }

                        if ((currentLine + ' ' + word).length <= maxCharsPerLine) {
                            currentLine = currentLine ? currentLine + ' ' + word : word;
                        } else {
                            if (currentLine) lines.push(currentLine);
                            currentLine = word.length <= maxCharsPerLine ? word : word.substring(0, maxCharsPerLine - 3) + '...';
                        }
                        if (lines.length >= effectiveMaxLines) break;
                    }

                    // Add the last line if there's content and space
                    if (currentLine && lines.length < effectiveMaxLines && !moreIndicatorLine) {
                        lines.push(currentLine);
                    }

                    // Always add the "+X more" line at the end if it exists
                    if (moreIndicatorLine) {
                        lines.push(moreIndicatorLine);
                    }

                    truncatedContent = lines.join('\n');

                    const tooltipText = new FabricText(truncatedContent, {
                        left: pinBounds.left + pinBounds.width + 5,
                        top: pinBounds.top + pinBounds.height + 5,
                        fontSize: 40 * inverseScale * 0.5,
                        fill: 'white',
                        backgroundColor: 'rgba(0,0,0,0.7)',
                        fontFamily: 'Arial, sans-serif',
                        selectable: false,
                        evented: false,
                        padding: 40 * inverseScale * 0.5,
                        id: `marker-tooltip-${customData.pinId}` as any,
                    });

                    canvas.add(tooltipText);
                    canvas.bringObjectToFront(tooltipText);
                    canvas.renderAll();
                }
            }
            // Prevent event from bubbling up
            if (e && e.e) {
                e.e.stopPropagation();
            }

            // Return false to prevent other handlers
            return false;
        });

        pinGroup.on('mouseout', (e: TPointerEventInfo<any>) => {
            // Always remove tooltips on mouseout, regardless of target
            const existingTooltips = canvas.getObjects().filter((obj: any) => obj.id && obj.id.startsWith('marker-tooltip-'));
            if (existingTooltips.length > 0) {
                existingTooltips.forEach(tooltip => {
                    canvas.remove(tooltip);
                });
                canvas.renderAll();
            }

            // Prevent event from bubbling up
            if (e && e.e) {
                e.e.stopPropagation();
            }

            // Return false to prevent other handlers
            return false;
        });

        // Bring to front (ensure pins are always on top of the map)
        canvas.bringObjectToFront(pinGroup as any);
    }

    /**
     * Get formatted chat messages for a pin to display in tooltip
     */
    private getChatMessagesForTooltip(pinId: string): string {
        if (!this.store) {
            return '';
        }

        try {
            // Get thread ID for this pin using the mapping
            const getThreadIdForPin = this.store.selectSnapshot(ChatState.getThreadIdForPin);
            const threadId = getThreadIdForPin(pinId);

            if (!threadId) {
                return '';
            }

            // Get messages for this thread from message hierarchy
            const messageHierarchy = this.store.selectSnapshot(ChatState.getMessageHierarchy);
            const threadMessages = messageHierarchy[threadId] || [];

            if (threadMessages.length === 0) {
                return '';
            }

            // Limit to first 2 messages and format them more compactly
            const maxMessages = 2;
            const messagesToShow = threadMessages.slice(0, maxMessages);

            let chatText = '';
            messagesToShow
                .filter(message => message.message.trim() !== '')
                .forEach((message: ChatMessage) => {
                    // Truncate messages to fit better in tooltip width
                    const messageText = message.message.length > 40 ? message.message.substring(0, 40) + '...' : message.message;
                    chatText += `\n${messageText}`;
                });

            if (threadMessages.length > maxMessages) {
                chatText += `\n+${threadMessages.length - maxMessages} more`;
            }

            return chatText;
        } catch (error) {
            console.error('Error getting chat messages for tooltip:', error);
            return '';
        }
    }

    /**
     * Scale pin on selection/deselection
     */
    private scalePinOnSelect(pinGroup: FabricObjectWithPin, inverseScale: number, isSelected: boolean): void {
        // Cast to Group to access getObjects method
        const group = pinGroup as unknown as Group;
        const svgImage = group.getObjects()[0] as FabricImage;
        if (svgImage) {
            // When selected, scale to 1.3x (30% larger), when deselected, restore to original size
            const scaleMultiplier = isSelected ? 1.3 : 1.0;
            svgImage.set({
                scaleX: 0.4 * inverseScale * scaleMultiplier,
                scaleY: 0.4 * inverseScale * scaleMultiplier,
            });
        }
    }

    /**
     * Clean up pins for a map tab
     */
    clearPins(mapId: number): void {
        const mapTab = this.mapTabs.find(tab => tab.mapId === mapId);
        if (mapTab) {
            mapTab.pins = [];
            this.pinsChanged.emit({ mapId, pins: [] });
        }
    }

    /**
     * Delete a pin from the canvas
     */
    deletePin(mapId: number, pinId: string): void {
        this.removePin(mapId, pinId);

        // Emit a custom event to notify that a pin was deleted
        const customEvent = new CustomEvent('pin-deleted', {
            detail: {
                pinId: pinId,
                mapId: mapId,
            },
        });
        document.dispatchEvent(customEvent);
    }

    /**
     * Unregister a map tab from the pin manager
     */
    unregisterMapTab(mapId: number): void {
        this.mapTabs = this.mapTabs.filter(tab => tab.mapId !== mapId);
    }

    /**
     * Programmatically select a pin by its ID across all map tabs
     * This is used when entering a thread to visually highlight the associated pin
     * @param pinId The ID of the pin to select
     */
    selectPinProgrammatically(pinId: string): void {
        // Set flag to prevent triggering pin-clicked event
        this.isProgrammaticSelection = true;

        // Find the pin across all map tabs
        for (const mapTab of this.mapTabs) {
            const pin = mapTab.pins.find(p => p.id === pinId);
            if (pin && mapTab.canvas) {
                // Find the pin group on the canvas
                const canvas = mapTab.canvas;
                const pinObjects = canvas.getObjects().filter(obj => {
                    const pinObj = obj as FabricObjectWithPin;
                    return pinObj.customData && pinObj.customData.pinId === pinId && !pinObj.customData.isTrail;
                });

                if (pinObjects.length > 0) {
                    const pinGroup = pinObjects[0] as FabricObjectWithPin;
                    // Select the pin (this will trigger the 'selected' event handler)
                    canvas.setActiveObject(pinGroup as any);
                    canvas.requestRenderAll();
                }
                break; // Pin found, no need to search other tabs
            }
        }

        // Reset flag after a short delay to allow the selection event to complete
        setTimeout(() => {
            this.isProgrammaticSelection = false;
        }, 50);
    }

    /**
     * Programmatically deselect all pins across all map tabs
     * This is used when exiting a thread
     */
    deselectAllPinsProgrammatically(): void {
        // Set flag to prevent triggering pin-clicked event
        this.isProgrammaticSelection = true;

        // Deselect active objects on all canvases
        for (const mapTab of this.mapTabs) {
            if (mapTab.canvas) {
                mapTab.canvas.discardActiveObject();
                mapTab.canvas.requestRenderAll();
            }
        }

        // Reset flag after a short delay
        setTimeout(() => {
            this.isProgrammaticSelection = false;
        }, 50);
    }

    /**
     * Check if current selection is programmatic (to prevent event loops)
     */
    isProgrammaticSelectionActive(): boolean {
        return this.isProgrammaticSelection;
    }
}
