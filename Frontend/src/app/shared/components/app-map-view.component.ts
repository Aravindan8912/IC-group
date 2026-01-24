import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-map-view',
    templateUrl: './app-map-view.component.html',
})
export class AppMapViewComponent {
    @Input() latitude!: number;
    @Input() longitude!: number;
    options: google.maps.MapOptions = {
        center: { lat: this.latitude, lng: this.longitude },
        zoom: 4,
    };
}
