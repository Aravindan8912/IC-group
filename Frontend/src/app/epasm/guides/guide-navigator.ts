import { Guide, GuideSection } from 'src/app/models/guide';
import { GuideSectionTemplate } from 'src/app/models/guide-template';
import { EditorTypes } from 'src/app/models/types/guides.type';

export class GuideNavigator {
    private guide: Guide;
    private sections: GuideSection[] = [];
    private currentIndex = 0;
    private sectionTemplates: { [key: number]: GuideSectionTemplate } = {};

    constructor(guide: Guide, sectionTemplates: { [key: number]: GuideSectionTemplate }) {
        this.guide = guide;
        this.sectionTemplates = sectionTemplates;
        this.initialize();
    }

    private initialize(): void {
        if (this.guide && this.guide.sections) {
            this.sections = this.guide.sections;
            this.currentIndex = -1;
        }
    }

    get currentSection(): GuideSection | undefined {
        return this.sections.length > 0 ? this.sections[this.currentIndex] : undefined;
    }

    get totalSections(): number {
        return this.sections.length;
    }

    get currentSectionIndex(): number {
        return this.currentIndex;
    }

    get allSections(): GuideSection[] {
        return [...this.sections];
    }

    getViewerType(section: GuideSection): EditorTypes {
        if (!section) return EditorTypes.ContentPage;

        const template = this.sectionTemplates[section.templateId];
        return template ? template.editorType : EditorTypes.ContentPage;
    }

    getCurrentViewerType(): EditorTypes {
        if (!this.currentSection) {
            return EditorTypes.ContentPage; // Default to content page if no section
        }
        return this.getViewerType(this.currentSection);
    }

    canGoNext(): boolean {
        return this.currentIndex < this.sections.length - 1;
    }

    canGoPrevious(): boolean {
        return this.currentIndex > 0;
    }

    goToHome() {
        this.currentIndex = -1;
    }

    goToNext(): boolean {
        if (this.canGoNext()) {
            this.currentIndex++;
            return true;
        } else if (this.currentIndex === this.sections.length - 1) {
            // Set current index to -1 when navigating past the last section
            this.currentIndex = -1;
            return true;
        }
        return false;
    }

    goToPrevious(): boolean {
        if (this.canGoPrevious()) {
            this.currentIndex--;
            return true;
        } else if (this.currentIndex === 0) {
            // Set current index to -1 when navigating before the first section
            this.currentIndex = -1;
            return true;
        }
        return false;
    }

    goToSection(index: number): boolean {
        if (index >= 0 && index < this.sections.length) {
            this.currentIndex = index;
            return true;
        }
        return false;
    }

    updateSection(section: GuideSection): void {
        // Update the section in the current position
        this.sections[this.currentIndex] = section;

        // Update the guide sections
        this.guide.sections = [...this.sections];
    }
}
