import addresser from 'addresser';
// Types for address components

interface FormattedAddress {
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    zip: string;
}

export class AddressTokenizer {
    /**
     * Tokenizes and validates a US address string
     */
    static tokenize(address: string): FormattedAddress {
        try {
            const parsedAddress = addresser.parseAddress(address.replace(/^\s+|\s+$/g, ''));

            return {
                addressLine1: parsedAddress.addressLine1,
                addressLine2: (parsedAddress as never)['addressLine2'] || '',
                city: parsedAddress.placeName,
                state: parsedAddress.stateAbbreviation,
                zip: (parsedAddress as never)['zipCodePlusFour'] || parsedAddress.zipCode,
            };
        } catch (error) {
            throw new Error(`Address parsing failed: ${error}`);
        }
    }

    static formatError(error: string): string {
        // Remove the "Address parsing failed: " prefix if present
        const cleanError = error.replace('Address parsing failed: ', '').replace('Error: ', '');

        // Map technical errors to user-friendly messages
        const errorMap: Record<string, string> = {
            'Invalid or missing ZIP code': 'Please include a valid 5-digit ZIP code',
            'Invalid or missing state abbreviation': 'Please include a valid two-letter state code (e.g., NY, CA)',
            'Missing city': 'Please include a city name',
            'Invalid street number': 'Please start with a valid street number',
            'Could not properly split address into parts': 'Please check the address format and try again',
            'Invalid address input': 'Please enter a valid US address',
        };

        return errorMap[cleanError] || `Please check the address format and try again. More Info: ${cleanError}`;
    }
}
