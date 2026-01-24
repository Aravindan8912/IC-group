import { Component } from '@angular/core';
import { BaseSectionEditorComponent } from './base-section-editor.component';

@Component({
    selector: 'app-map-page-editor',
    template: `
        <div class="map-page-editor p-4 text-center">
            <h3>Map Page: {{ section.name }}</h3>
        </div>
    `,
})
export class MapPageEditorComponent extends BaseSectionEditorComponent {}
