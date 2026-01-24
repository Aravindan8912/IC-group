import { Directive, ElementRef, HostListener, Input, OnInit, Renderer2 } from '@angular/core';

@Directive({
    selector: '[appCharacterCounter]',
})
export class CharacterCounterDirective implements OnInit {
    @Input('appCharacterCounter') maxLength = 0;

    private counterElement!: HTMLSpanElement;

    constructor(
        private el: ElementRef,
        private renderer: Renderer2
    ) {}

    ngOnInit(): void {
        if (this.maxLength > 0) {
            this.createCounterElement();
            this.updateCounter();
        }
    }

    private createCounterElement(): void {
        // Create counter span element
        this.counterElement = this.renderer.createElement('span');
        this.renderer.addClass(this.counterElement, 'character-counter');
        this.renderer.setStyle(this.counterElement, 'display', 'block');
        this.renderer.setStyle(this.counterElement, 'text-align', 'right');
        this.renderer.setStyle(this.counterElement, 'font-size', '12px');
        this.renderer.setStyle(this.counterElement, 'color', '#999');
        this.renderer.setStyle(this.counterElement, 'margin-top', '4px');

        // Find the ant-form-item-control-input wrapper
        let current = this.el.nativeElement.parentNode;
        let controlInputWrapper = null;

        // Traverse up to find ant-form-item-control-input
        while (current && current.classList) {
            if (current.classList.contains('ant-form-item-control-input')) {
                controlInputWrapper = current;
                break;
            }
            current = current.parentNode;
        }

        // Insert after the control input wrapper if found
        if (controlInputWrapper && controlInputWrapper.parentNode) {
            this.renderer.insertBefore(controlInputWrapper.parentNode, this.counterElement, controlInputWrapper.nextSibling);
        } else {
            // Fallback: insert after the input element's parent
            const parent = this.el.nativeElement.parentNode;
            this.renderer.insertBefore(parent, this.counterElement, this.el.nativeElement.nextSibling);
        }
    }

    @HostListener('input') onInput(): void {
        this.updateCounter();
    }

    @HostListener('keyup') onKeyUp(): void {
        this.updateCounter();
    }

    private updateCounter(): void {
        if (!this.counterElement) return;

        const currentLength = this.el.nativeElement.value?.length || 0;
        const remaining = this.maxLength - currentLength;

        this.renderer.setProperty(this.counterElement, 'textContent', `${remaining} character${remaining !== 1 ? 's' : ''} remaining`);

        // Change color when approaching limit
        if (remaining <= 0) {
            this.renderer.setStyle(this.counterElement, 'color', '#ff4d4f');
        } else if (remaining <= 20) {
            this.renderer.setStyle(this.counterElement, 'color', '#faad14');
        } else {
            this.renderer.setStyle(this.counterElement, 'color', '#999');
        }
    }
}
