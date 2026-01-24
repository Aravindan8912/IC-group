import { Component, Input } from '@angular/core';
import { AccountAddress } from 'src/app/models/account-address';
import { GoogleMapsService } from '../services/google-maps.service';

@Component({
    selector: 'app-address-view',
    templateUrl: './address-view.component.html',
})
export class AddressViewComponent {
    @Input() address!: AccountAddress;

    get googleMapLink(): string {
        return this.googleMapService.createMapsLink(this.address.fullAddress);
    }

    constructor(private googleMapService: GoogleMapsService) {}
}
