import { Component } from '@angular/core';
import { BaseSectionEditorComponent } from './base-section-editor.component';

@Component({
    selector: 'app-emergency-numbers-editor',
    template: `
        <div class="emergency-numbers-editor p-4 text-center">
            <h3>Emergency Numbers Page: {{ section.name }}</h3>
        </div>
    `,
})
export class EmergencyNumbersEditorComponent extends BaseSectionEditorComponent {}
