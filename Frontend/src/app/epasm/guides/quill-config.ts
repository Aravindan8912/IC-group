import { QuillModules } from 'ngx-quill';

export const DEFAULT_QUILL_CONFIG: QuillModules = {
    toolbar: [
        ['bold', 'italic'],
        [{ list: 'ordered' }, { list: 'bullet' }],
        [{ indent: '-1' }, { indent: '+1' }],
        [{ color: [] }],
        ['clean'],
    ],
};

// Get plain text content from Quill's delta format for character counting
export function getPlainTextFromQuill(deltaContent: string): string {
    if (!deltaContent) {
        return '';
    }

    return deltaContent;
}
