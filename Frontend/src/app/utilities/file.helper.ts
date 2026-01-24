export type IconMapping = { [key: string]: string };

export class FileHelper {
    static getExtensionFromUrl(url: string): string {
        let pathname = '';
        try {
            // Use a URL object to parse the full URL if it's absolute, or just use the input if it's a path
            pathname = new URL(url).pathname;
        } catch (error) {
            /* empty */
        }

        // Find the last dot in the pathname
        const lastDotIndex = pathname.lastIndexOf('.');

        // Find the last slash in the pathname
        const lastSlashIndex = pathname.lastIndexOf('/');

        // Ensure the dot is in the last portion of the path (after the last slash)
        if (lastDotIndex > lastSlashIndex) {
            // Extract and return the extension without the dot
            return pathname.substring(lastDotIndex + 1);
        }

        return ''; // Return empty string if there's no extension
    }

    static getFilenameFromUrl(url: string): string | null {
        try {
            const urlObject = new URL(url);
            const pathname = urlObject.pathname;
            const filename = pathname.split('/').pop(); // Get the last element after the last '/'
            return filename ? decodeURIComponent(filename) : null; // Handle URL encoding and return the filename
        } catch (error) {
            console.error('Invalid URL', error);
            return null; // or throw, depending on your error handling strategy
        }
    }

    static getNgZorroFileIconName(fileExtension: string): string {
        const iconMapping: IconMapping = {
            pdf: 'file-pdf',
            doc: 'file-word',
            docx: 'file-word',
            xls: 'file-excel',
            xlsx: 'file-excel',
            ppt: 'file-ppt',
            pptx: 'file-ppt',
            jpg: 'file-jpg',
            jpeg: 'file-jpg',
            png: 'file-png',
            gif: 'file-gif',
            txt: 'file-text',
            mp4: 'file-video',
            mp3: 'file-audio',
            zip: 'file-zip',
            rar: 'file-zip',
            html: 'file-html',
            css: 'file-css',
            js: 'file-js',
            json: 'file-unknown',
            // Add more mappings as needed
        };

        // Remove the dot at the beginning of the file extension if present and convert to lower case
        const normalizedExtension = fileExtension.replace(/^\./, '').toLowerCase();

        // Return the corresponding icon name, or a default icon if no match is found
        return iconMapping[normalizedExtension] || 'file';
    }
}
