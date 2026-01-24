import { Pipe, PipeTransform } from '@angular/core';
import { PIN_TYPES } from '../../models/types/pin.type';

@Pipe({
    name: 'pinImage',
})
export class PinImagePipe implements PipeTransform {
    // Create a static mapping of pin types to their SVG paths
    private readonly pinTypeMap = new Map<string, string>();

    constructor() {
        // Initialize the mapping once
        PIN_TYPES.forEach(pinConfig => {
            this.pinTypeMap.set(pinConfig.type.toUpperCase(), pinConfig.svgPath);
            this.pinTypeMap.set(pinConfig.label.toUpperCase(), pinConfig.svgPath);
        });
    }

    transform(value: string): string {
        if (!value) return value;

        // Create a more targeted approach - try to find the longest matching pin type
        const pinPattern = /PIN:([a-zA-Z_\s]+)/gi;

        return value.replace(pinPattern, (fullMatch, capturedText) => {
            const words = capturedText.trim().split(/\s+/);

            // Try progressively shorter combinations starting from the captured text
            for (let i = Math.min(words.length, 3); i >= 1; i--) {
                const candidate = words.slice(0, i).join(' ').toUpperCase();

                // First try exact match
                let svgPath = this.pinTypeMap.get(candidate);

                // Try with underscores
                if (!svgPath) {
                    const withUnderscores = candidate.replace(/\s+/g, '_');
                    svgPath = this.pinTypeMap.get(withUnderscores);
                }

                // Try with spaces
                if (!svgPath) {
                    const withSpaces = candidate.replace(/_/g, ' ');
                    svgPath = this.pinTypeMap.get(withSpaces);
                }

                if (svgPath) {
                    const matchedPortion = words.slice(0, i).join(' ');
                    const replacement = `<img src="${svgPath}" alt="${matchedPortion}" class="inline-block w-4 h-4 mx-1" style="vertical-align: text-bottom;" />`;

                    // Replace only the matched portion and keep the rest as text
                    const remainingText = words.slice(i).join(' ');
                    return replacement + (remainingText ? ' ' + remainingText : '');
                }
            }

            // Return original text if no matching pin type found
            return fullMatch;
        });
    }
}
