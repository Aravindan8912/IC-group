export class SaveAsHelper {
    static xlsx(data: any, fileName: string) {
        const blob = new Blob([data], { type: 'application/vnd.ms-excel' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    static pdf(pdfBlob: Blob, fileName: string) {
        const blobUrl = URL.createObjectURL(pdfBlob);

        // Open in new window
        window.open(blobUrl, '_blank');

        // Clean up the blob URL after a delay
        setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
    }

    static zip(zipBlob: Blob, fileName: string) {
        const blob = new Blob([zipBlob], { type: 'application/zip' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        // Clean up the blob URL after a delay
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    static file(data: any, fileName: string) {
        const blob = new Blob([data]);
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    static triggerHiddenDownload(presignedUrl: string, filename: string) {
        const fileUrl = new URL(presignedUrl);
        if (fileUrl.pathname.endsWith('.pdf')) {
            SaveAsHelper.fetchAndDisplayPdf(presignedUrl);
            return;
        }
        if (['jpg', 'jpeg', 'png', 'gif'].some(ext => fileUrl.pathname.endsWith(ext))) {
            window.open(presignedUrl, '_blank');
            return;
        }
        const link = document.createElement('a');
        link.href = presignedUrl;
        link.target = '_blank';
        link.download = filename; // This attribute prompts the save dialog in browsers
        link.style.display = 'none'; // Hide the link
        document.body.appendChild(link); // Required for Firefox
        link.click(); // Simulate the click event
        document.body.removeChild(link); // Clean up
    }

    private static fetchAndDisplayPdf(url: string) {
        // Fetch the file as a blob
        fetch(url)
            .then(response => response.blob())
            .then(blob => {
                // Create a new blob with the correct content type
                const pdfBlob = new Blob([blob], { type: 'application/pdf' });
                const blobUrl = URL.createObjectURL(pdfBlob);

                // Open in new window
                window.open(blobUrl, '_blank');

                // Clean up the blob URL after a delay
                setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
            })
            .catch(error => {
                console.error('Error fetching PDF:', error);
            });
    }
}
