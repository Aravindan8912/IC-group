declare module 'quill' {
    export interface QuillOptions {
        debug?: string | boolean;
        modules?: Record<string, any>;
        placeholder?: string;
        readOnly?: boolean;
        theme?: string;
        formats?: string[];
        bounds?: HTMLElement | string;
        scrollingContainer?: HTMLElement | string;
        strict?: boolean;
    }

    export interface Delta {
        ops?: Array<any>;
        retain?: number;
        delete?: number;
        insert?: any;
    }

    export default class Quill {
        constructor(container: string | Element, options?: QuillOptions);
        container: Element;
        root: Element;
        clipboard: any;
        scroll: any;
        on(eventName: string, handler: Function): Quill;
        dangerouslyPasteHTML(index: number, html: string, source?: string): void;
        dangerouslyPasteHTML(html: string, source?: string): void;
        deleteText(index: number, length: number, source?: string): Delta;
        disable(): void;
        enable(enabled?: boolean): void;
        getContents(index?: number, length?: number): Delta;
        getLength(): number;
        getText(index?: number, length?: number): string;
        insertEmbed(index: number, type: string, value: any, source?: string): Delta;
        insertText(index: number, text: string, source?: string): Delta;
        insertText(index: number, text: string, format: string, value: any, source?: string): Delta;
        insertText(index: number, text: string, formats: any, source?: string): Delta;
        pasteHTML(index: number, html: string, source?: string): void;
        pasteHTML(html: string, source?: string): void;
        setContents(delta: any, source?: string): Delta;
        setText(text: string, source?: string): Delta;
        update(source?: string): void;
        updateContents(delta: any, source?: string): Delta;
        format(name: string, value: any, source?: string): Delta;
        formatLine(index: number, length: number, source?: string): Delta;
        formatLine(index: number, length: number, format: string, value: any, source?: string): Delta;
        formatLine(index: number, length: number, formats: any, source?: string): Delta;
        formatText(index: number, length: number, source?: string): Delta;
        formatText(index: number, length: number, format: string, value: any, source?: string): Delta;
        formatText(index: number, length: number, formats: any, source?: string): Delta;
        getFormat(range?: Range): any;
        getFormat(index: number, length?: number): any;
        removeFormat(index: number, length: number, source?: string): Delta;
        getSelection(focus?: boolean): Range;
        setSelection(index: number, length: number, source?: string): void;
        setSelection(range: Range, source?: string): void;
        focus(): void;
        blur(): void;
        hasFocus(): boolean;
        getBounds(index: number, length?: number): any;
        getModule(name: string): any;
        addContainer(className: string, refNode?: any): HTMLDivElement;
        addContainer(containerNode: any, refNode?: any): HTMLDivElement;
    }
}
