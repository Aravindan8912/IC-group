import { Injectable } from '@angular/core';

@Injectable({
    providedIn: 'root',
})
export class GoogleMapsService {
    createMapsLink(address: string, modernFormat = true): string {
        // Remove markdown-style formatting (like ** for bold)
        let cleanAddress = address.replace(/\*+/g, '');

        // Clean up extra whitespace and commas
        cleanAddress = cleanAddress.replace(/\s+/g, ' ').replace(/,\s*/g, ' ').trim();

        // URL encode the address
        const encodedAddress = encodeURIComponent(cleanAddress);

        // Return the appropriate format
        if (modernFormat) {
            return `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
        } else {
            return `https://www.google.com/maps?q=${encodedAddress}`;
        }
    }
}
