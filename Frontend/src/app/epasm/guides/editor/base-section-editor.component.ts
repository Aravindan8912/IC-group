import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { GuideSection } from 'src/app/models/guide';

@Component({
    selector: 'app-base-section-editor',
    template: '',
})
export class BaseSectionEditorComponent implements OnInit {
    @Input() section!: GuideSection;
    @Output() sectionChange = new EventEmitter<GuideSection>();

    ngOnInit(): void {
        // Ensure we have a data object
        if (!this.section.data) {
            this.section.data = {} as never;
        }
    }

    updateSection(): void {
        this.sectionChange.emit(this.section);
    }
}
