import { Canvas } from 'fabric';
import { PIN_TYPES, MapPin } from '../../models/types/pin.type';
import { PinManager } from './pin-manager';

/**
 * Handles pin context menu creation and management
 * Provides right-click context menu functionality for pins with proper browser compatibility
 */
export class PinContextMenu {
    private pinManager?: PinManager;

    constructor(pinManager?: PinManager) {
        this.pinManager = pinManager;
    }

    /**
     * Show context menu for pin right-click
     * Shows Change Pin and Delete Pin with submenus if multiple pins exist
     * If target is provided, positions menu at the pin location; otherwise uses mouse position
     */
    showPinContextMenu(evt: MouseEvent, mapId: number, pins: MapPin[], canvas: Canvas, target?: any): void {
        // Remove any existing context menus and submenus
        const existingMenus = document.querySelectorAll('[id^="pin-context-menu-"]');
        existingMenus.forEach(menu => menu.remove());

        const hasMultiplePins = pins.length > 1;

        // Calculate menu position
        let menuX = evt.clientX;
        let menuY = evt.clientY;

        // If we have a target (the pin object), calculate its screen position
        if (target && target.left !== undefined && target.top !== undefined) {
            const canvasEl = canvas.getElement();
            const rect = canvasEl.getBoundingClientRect();
            const vpt = canvas.viewportTransform;

            if (vpt) {
                // Transform pin's canvas coordinates to viewport coordinates
                const viewportX = target.left * vpt[0] + vpt[4];
                const viewportY = target.top * vpt[3] + vpt[5];

                // Convert viewport coordinates to screen coordinates
                menuX = rect.left + viewportX;
                menuY = rect.top + viewportY;
            }
        }

        // Create main context menu
        const contextMenu = document.createElement('div');
        contextMenu.id = `pin-context-menu-main`;
        contextMenu.style.position = 'absolute';
        contextMenu.style.backgroundColor = 'white';
        contextMenu.style.border = '1px solid #ccc';
        contextMenu.style.borderRadius = '4px';
        contextMenu.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
        contextMenu.style.zIndex = '1000';
        contextMenu.style.minWidth = '150px';
        contextMenu.style.left = menuX + 'px';
        contextMenu.style.top = menuY + 'px';

        // CRITICAL FIX: Apply contextmenu prevention to the dynamically created context menu elements
        const preventMenuContext = (e: MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            return false;
        };

        // Get native addEventListener to bypass Zone.js passive listener forcing
        const nativeAddEventListener =
            (contextMenu as any).__zone_symbol__addEventListener ||
            (document as any).__zone_symbol__addEventListener ||
            contextMenu.addEventListener.bind(contextMenu);

        // Apply contextmenu prevention to the main menu DIV and all its children
        try {
            nativeAddEventListener.call(contextMenu, 'contextmenu', preventMenuContext, { capture: true, passive: false });
            nativeAddEventListener.call(contextMenu, 'contextmenu', preventMenuContext, { capture: false, passive: false });
        } catch (error) {
            // Fallback to regular addEventListener if native method fails
            contextMenu.addEventListener('contextmenu', preventMenuContext, true);
            contextMenu.addEventListener('contextmenu', preventMenuContext, false);
        }

        // Change Pin option
        const changePinOption = document.createElement('div');
        changePinOption.innerHTML = hasMultiplePins ? 'Change Pin <span style="float: right;">▶</span>' : 'Change Pin';
        changePinOption.style.padding = '8px 12px';
        changePinOption.style.cursor = 'pointer';
        changePinOption.style.fontSize = '14px';
        changePinOption.style.borderBottom = '1px solid #f0f0f0';
        changePinOption.style.position = 'relative';

        // Apply contextmenu prevention to this option div
        try {
            nativeAddEventListener.call(changePinOption, 'contextmenu', preventMenuContext, { capture: true, passive: false });
            nativeAddEventListener.call(changePinOption, 'contextmenu', preventMenuContext, { capture: false, passive: false });
        } catch (error) {
            changePinOption.addEventListener('contextmenu', preventMenuContext, true);
            changePinOption.addEventListener('contextmenu', preventMenuContext, false);
        }

        let changeSubmenu: HTMLDivElement | null = null;

        if (hasMultiplePins) {
            // Show submenu on hover
            changePinOption.onmouseenter = () => {
                changePinOption.style.backgroundColor = '#f5f5f5';
                // Close delete submenu if open
                if (deleteSubmenu) {
                    deleteSubmenu.remove();
                    deleteSubmenu = null;
                    deletePinOption.style.backgroundColor = 'white';
                }
                changeSubmenu = this.createPinSubmenu(pins, mapId, 'change', canvas, contextMenu);
            };
            changePinOption.onmouseleave = (e: MouseEvent) => {
                const relatedTarget = e.relatedTarget as HTMLElement;
                if (!changeSubmenu?.contains(relatedTarget)) {
                    changePinOption.style.backgroundColor = 'white';
                    if (changeSubmenu) {
                        changeSubmenu.remove();
                        changeSubmenu = null;
                    }
                }
            };
        } else {
            // Single pin - direct action
            const pin = pins[0];
            const pinConfig = PIN_TYPES.find(p => p.type === pin.pinType) || PIN_TYPES[0];
            changePinOption.onmouseover = () => (changePinOption.style.backgroundColor = '#f5f5f5');
            changePinOption.onmouseout = () => (changePinOption.style.backgroundColor = 'white');
            changePinOption.onclick = () => {
                const customEvent = new CustomEvent('pin-dblclicked', {
                    detail: {
                        pinId: pin.id,
                        mapId: mapId,
                        comments: pin.comments,
                        type: pinConfig.label,
                        photoUrls: pin.photoUrls || [],
                    },
                });
                document.dispatchEvent(customEvent);
                contextMenu.remove();
                canvas.renderAll();
            };
        }

        // Delete Pin option
        const deletePinOption = document.createElement('div');
        deletePinOption.innerHTML = hasMultiplePins ? 'Delete Pin <span style="float: right;">▶</span>' : 'Delete Pin';
        deletePinOption.style.padding = '8px 12px';
        deletePinOption.style.cursor = 'pointer';
        deletePinOption.style.fontSize = '14px';
        deletePinOption.style.position = 'relative';

        // Apply contextmenu prevention to this option div
        try {
            nativeAddEventListener.call(deletePinOption, 'contextmenu', preventMenuContext, { capture: true, passive: false });
            nativeAddEventListener.call(deletePinOption, 'contextmenu', preventMenuContext, { capture: false, passive: false });
        } catch (error) {
            deletePinOption.addEventListener('contextmenu', preventMenuContext, true);
            deletePinOption.addEventListener('contextmenu', preventMenuContext, false);
        }

        let deleteSubmenu: HTMLDivElement | null = null;

        if (hasMultiplePins) {
            // Show submenu on hover
            deletePinOption.onmouseenter = () => {
                deletePinOption.style.backgroundColor = '#f5f5f5';
                // Close change submenu if open
                if (changeSubmenu) {
                    changeSubmenu.remove();
                    changeSubmenu = null;
                    changePinOption.style.backgroundColor = 'white';
                }
                deleteSubmenu = this.createPinSubmenu(pins, mapId, 'delete', canvas, contextMenu);
            };
            deletePinOption.onmouseleave = (e: MouseEvent) => {
                const relatedTarget = e.relatedTarget as HTMLElement;
                if (!deleteSubmenu?.contains(relatedTarget)) {
                    deletePinOption.style.backgroundColor = 'white';
                    if (deleteSubmenu) {
                        deleteSubmenu.remove();
                        deleteSubmenu = null;
                    }
                }
            };
        } else {
            // Single pin - direct action
            const pin = pins[0];
            deletePinOption.onmouseover = () => (deletePinOption.style.backgroundColor = '#f5f5f5');
            deletePinOption.onmouseout = () => (deletePinOption.style.backgroundColor = 'white');
            deletePinOption.onclick = () => {
                if (this.pinManager) {
                    this.pinManager.deletePin(mapId, pin.id);
                }
                contextMenu.remove();
                canvas.renderAll();
            };
        }

        contextMenu.appendChild(changePinOption);
        contextMenu.appendChild(deletePinOption);
        document.body.appendChild(contextMenu);

        // Adjust position to keep menu on screen
        const menuRect = contextMenu.getBoundingClientRect();
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;

        // Adjust horizontal position if menu goes off right edge
        if (menuRect.right > windowWidth) {
            menuX = windowWidth - menuRect.width - 10; // 10px padding from edge
            contextMenu.style.left = menuX + 'px';
        }

        // Adjust vertical position if menu goes off bottom edge
        if (menuRect.bottom > windowHeight) {
            menuY = windowHeight - menuRect.height - 10; // 10px padding from edge
            contextMenu.style.top = menuY + 'px';
        }

        // Ensure menu doesn't go off left edge
        if (menuX < 10) {
            contextMenu.style.left = '10px';
        }

        // Ensure menu doesn't go off top edge
        if (menuY < 10) {
            contextMenu.style.top = '10px';
        }

        // Close context menu when clicking or touching elsewhere
        const closeMenu = (event: MouseEvent | TouchEvent) => {
            const target = event.target as Node;
            if (!contextMenu.contains(target) && !changeSubmenu?.contains(target) && !deleteSubmenu?.contains(target)) {
                contextMenu.remove();
                if (changeSubmenu) changeSubmenu.remove();
                if (deleteSubmenu) deleteSubmenu.remove();
                document.removeEventListener('click', closeMenu);
                document.removeEventListener('touchstart', closeMenu);
            }
        };
        setTimeout(() => {
            document.addEventListener('click', closeMenu);
            document.addEventListener('touchstart', closeMenu);
        }, 10);
    }

    /**
     * Create submenu showing all pins for selection
     */
    private createPinSubmenu(
        pins: MapPin[],
        mapId: number,
        action: 'change' | 'delete',
        canvas: Canvas,
        parentMenu: HTMLElement
    ): HTMLDivElement {
        const submenu = document.createElement('div');
        submenu.id = `pin-context-menu-submenu-${action}`;
        submenu.style.position = 'absolute';
        submenu.style.backgroundColor = 'white';
        submenu.style.border = '1px solid #ccc';
        submenu.style.borderRadius = '4px';
        submenu.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
        submenu.style.zIndex = '1001';
        submenu.style.minWidth = '200px';
        submenu.style.maxHeight = '300px';
        submenu.style.overflowY = 'auto';

        // CRITICAL FIX: Apply contextmenu prevention to the submenu
        const preventSubmenuContext = (e: MouseEvent) => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            return false;
        };

        // Get native addEventListener to bypass Zone.js
        const nativeAddEventListener =
            (submenu as any).__zone_symbol__addEventListener ||
            (document as any).__zone_symbol__addEventListener ||
            submenu.addEventListener.bind(submenu);

        // Apply contextmenu prevention to the submenu
        try {
            nativeAddEventListener.call(submenu, 'contextmenu', preventSubmenuContext, { capture: true, passive: false });
            nativeAddEventListener.call(submenu, 'contextmenu', preventSubmenuContext, { capture: false, passive: false });
        } catch (error) {
            submenu.addEventListener('contextmenu', preventSubmenuContext, true);
            submenu.addEventListener('contextmenu', preventSubmenuContext, false);
        }

        // Position submenu to the right of parent menu
        const parentRect = parentMenu.getBoundingClientRect();
        submenu.style.left = parentRect.right + 'px';
        submenu.style.top = parentRect.top + 'px';

        // Create option for each pin
        pins.forEach((pin, index) => {
            const pinConfig = PIN_TYPES.find(p => p.type === pin.pinType) || PIN_TYPES[0];
            const pinOption = document.createElement('div');

            // Display pin type and truncated comment
            const commentPreview = pin.comments ? pin.comments.substring(0, 30) + (pin.comments.length > 30 ? '...' : '') : 'No comment';

            pinOption.innerHTML = `
                <div style="display: flex; align-items: center; gap: 8px;">
                    <span style="color: ${pinConfig.color}; font-size: 16px;">●</span>
                    <div style="flex: 1;">
                        <div style="font-weight: 500; font-size: 13px;">${pinConfig.label}</div>
                        <div style="font-size: 11px; color: #666;">${commentPreview}</div>
                    </div>
                </div>
            `;

            pinOption.style.padding = '10px 12px';
            pinOption.style.cursor = 'pointer';
            pinOption.style.fontSize = '14px';
            pinOption.style.borderBottom = index < pins.length - 1 ? '1px solid #f0f0f0' : 'none';

            pinOption.onmouseover = () => (pinOption.style.backgroundColor = '#f5f5f5');
            pinOption.onmouseout = () => (pinOption.style.backgroundColor = 'white');

            // Apply contextmenu prevention to each pin option
            try {
                nativeAddEventListener.call(pinOption, 'contextmenu', preventSubmenuContext, { capture: true, passive: false });
                nativeAddEventListener.call(pinOption, 'contextmenu', preventSubmenuContext, { capture: false, passive: false });
            } catch (error) {
                pinOption.addEventListener('contextmenu', preventSubmenuContext, true);
                pinOption.addEventListener('contextmenu', preventSubmenuContext, false);
            }

            pinOption.onclick = () => {
                if (action === 'change') {
                    const customEvent = new CustomEvent('pin-dblclicked', {
                        detail: {
                            pinId: pin.id,
                            mapId: mapId,
                            comments: pin.comments,
                            type: pinConfig.label,
                            photoUrls: pin.photoUrls || [],
                        },
                    });
                    document.dispatchEvent(customEvent);
                } else if (action === 'delete') {
                    if (this.pinManager) {
                        this.pinManager.deletePin(mapId, pin.id);
                    }
                }
                // Remove all menus
                parentMenu.remove();
                submenu.remove();
                canvas.renderAll();
            };

            submenu.appendChild(pinOption);
        });

        // Handle submenu mouse leave
        submenu.onmouseleave = (e: MouseEvent) => {
            const relatedTarget = e.relatedTarget as HTMLElement;
            if (!parentMenu.contains(relatedTarget)) {
                submenu.remove();
            }
        };

        document.body.appendChild(submenu);
        return submenu;
    }
}
