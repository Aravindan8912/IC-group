import { Component, OnInit } from '@angular/core';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { PinType, PIN_TYPES } from '../../models/types/pin.type';

@Component({
    selector: 'app-pin-dialog',
    templateUrl: './pin-dialog.component.html',
    styleUrls: ['./pin-dialog.component.less'],
})
export class PinDialogComponent implements OnInit {
    x = 0;
    y = 0;
    mapId = 0;

    pinTypes = PIN_TYPES;
    selectedPinType: PinType = PinType.GUNMAN;
    comments = '';

    constructor(private modal: NzModalRef) {
        // Get data from modal
        const data = this.modal.getConfig().nzData;
        if (data) {
            this.x = data.x || 0;
            this.y = data.y || 0;
            this.mapId = data.mapId || 0;
        }
    }

    ngOnInit(): void {
        // Default to the first pin type
        this.selectedPinType = this.pinTypes[0].type;
    }

    /**
     * Select a pin type
     */
    selectPinType(type: PinType): void {
        this.selectedPinType = type;
    }

    /**
     * Close the dialog and save the pin
     * This auto-saves when user closes the dialog, making it more intuitive
     */
    close(): void {
        // Always save the pin when closing (with current comments and pin type)
        this.modal.destroy({
            action: 'add',
            pin: {
                x: this.x,
                y: this.y,
                mapId: this.mapId,
                pinType: this.selectedPinType,
                comments: this.comments,
            },
        });
    }
}
