import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Guide, GuideSection } from 'src/app/models/guide';
import { GuideConfigurationSection } from 'src/app/models/types/guides.type';

@Component({
    template: '',
})
export class BaseSectionViewerComponent {
    @Input() section!: GuideSection;
    @Input() guideConfiguration: GuideConfigurationSection | undefined;
    @Input() guide!: Guide;
    @Output() sectionChange = new EventEmitter<GuideSection>();

    updateSection(): void {
        this.sectionChange.emit(this.section);
    }
}
