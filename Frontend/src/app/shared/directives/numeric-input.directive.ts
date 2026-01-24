import { Directive, ElementRef, HostListener, Input } from '@angular/core';

@Directive({
    selector: '[appNumericInput]'
})
export class NumericInputDirective {
    @Input('minValue') minValue: number = 0;
    @Input('maxValue') maxValue?: number;

    constructor(private el: ElementRef) {}

    @HostListener('keydown', ['$event']) onKeyDown(event: KeyboardEvent): boolean {
        // Allow: navigation and editing keys
        const allowedKeys = [
            'Backspace', 'Delete', 'Tab', 'Escape', 'Enter',
            'Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'
        ];
        
        if (allowedKeys.includes(event.key)) {
            return true;
        }
        
        // Allow: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X, Ctrl+Z
        if (event.ctrlKey && ['a', 'c', 'v', 'x', 'z'].includes(event.key.toLowerCase())) {
            return true;
        }
        
        // Allow: F1-F12
        if (event.key.startsWith('F') && event.key.length <= 3) {
            return true;
        }
        
        // Allow only numeric keys (0-9)
        if (/^[0-9]$/.test(event.key)) {
            return true;
        }
        
        // Block all other keys including letters
        event.preventDefault();
        event.stopPropagation();
        return false;
    }

    @HostListener('input', ['$event']) onInput(event: any): void {
        const input = event.target as HTMLInputElement;
        // Remove any non-numeric characters
        let numericValue = input.value.replace(/[^0-9]/g, '');

        if (numericValue) {
            let parsedValue = parseInt(numericValue, 10);

            // Ensure value is not less than minValue
            if (parsedValue < this.minValue) {
                parsedValue = this.minValue;
                numericValue = this.minValue.toString();
            }

            // Ensure value does not exceed maxValue (if set)
            if (this.maxValue !== undefined && parsedValue > this.maxValue) {
                parsedValue = this.maxValue;
                numericValue = this.maxValue.toString();
            }

            if (input.value !== numericValue) {
                input.value = numericValue;
                // Trigger input event to update ngModel
                input.dispatchEvent(new Event('input', { bubbles: true }));
            }
        } else if (input.value !== '') {
            // If non-numeric input, clear it
            input.value = '';
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }

    @HostListener('paste', ['$event']) onPaste(event: ClipboardEvent): void {
        event.preventDefault();
        const clipboardData = event.clipboardData?.getData('text') || '';
        const numericOnly = clipboardData.replace(/[^0-9]/g, '');
        
        if (numericOnly) {
            const input = event.target as HTMLInputElement;
            input.value = numericOnly;
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }

    @HostListener('blur', ['$event']) onBlur(event: any): void {
        const input = event.target as HTMLInputElement;
        
        // If field is empty on blur, set to minimum value
        if (input.value === '' || input.value === null) {
            input.value = this.minValue.toString();
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }
}