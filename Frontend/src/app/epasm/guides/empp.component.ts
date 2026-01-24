import { Component, OnInit, ChangeDetectorRef, ViewChild, TemplateRef } from '@angular/core';
import { GuideService } from './guide.service';
import { GuideConfigurationSection, GuideTypes } from 'src/app/models/types/guides.type';
import { AuthService } from 'src/app/auth/auth.service';
import { Guide, GuideSection, GuideSearch } from 'src/app/models/guide';
import { GuideSectionTemplate, GuideTemplate } from 'src/app/models/guide-template';
import { GuideNavigator } from './guide-navigator';
import { EditorTypes } from 'src/app/models/types/guides.type';
import { SaveAsHelper } from 'src/app/utilities/save-as.helper';
import { NzTableSearch, NzTableData } from 'src/app/utilities/nz-table.adapter';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';

@Component({
    templateUrl: './empp.component.html',
})
export class EmppComponent implements OnInit {
    @ViewChild('tplEditGuideName') tplEditGuideName!: TemplateRef<object>;

    accountId = this.authService.getAccountId();
    guide: Guide | null = null;
    allGuides: Guide[] = [];
    selectedGuideId: number | null = null;
    originalSectionTemplates: GuideSectionTemplate[] = [];
    sectionTemplateMap: { [key: number]: GuideSectionTemplate } = {};
    sectionTemplates: GuideSection[] = [];
    guideType = GuideTypes.EmergencyMapAndProceduresPoster;
    guideTemplate: GuideTemplate | null = null;
    dataLoaded = false;
    isDownloading = false;
    isGeneratingPosters = false;

    navigator: GuideNavigator | null = null;
    editorTypes = EditorTypes;

    // Properties for edit guide name modal
    editingGuideName = '';
    private editNameModalRef: NzModalRef | null = null;

    constructor(
        private authService: AuthService,
        private guideService: GuideService,
        private cdr: ChangeDetectorRef,
        private modalService: NzModalService,
        private notification: NzNotificationService
    ) {}

    ngOnInit() {
        this.loadTemplatesAndConfiguration();
    }

    private loadTemplatesAndConfiguration(): void {
        // Get the section templates and convert to GuideSection objects
        this.guideService.getGuideSectionTemplate(this.guideType).subscribe(gsTemplates => {
            this.originalSectionTemplates = gsTemplates;

            // Create section template map for easy lookup
            gsTemplates.forEach(template => {
                this.sectionTemplateMap[template.id] = template;
            });

            // Convert GuideSectionTemplate objects to GuideSection objects
            this.sectionTemplates = this.originalSectionTemplates
                .filter(t => t.editorType !== EditorTypes.EmergencyMapPosterPage)
                .map(template => {
                    const section = new GuideSection();
                    section.name = template.name;
                    section.id = template.id;
                    // Store reference to the original template ID if needed for the future
                    section.templateId = template.id;
                    section.data = template.data;
                    return section;
                });

            this.checkDataLoaded();
        });

        // Get the guide template to check which sections can be swapped
        this.guideService.getGuideTemplate(this.guideType).subscribe(gTemplates => {
            if (gTemplates && gTemplates.length > 0) {
                this.guideTemplate = gTemplates[0];
            }
            this.checkDataLoaded();
        });

        const tableSearch = new NzTableSearch<GuideSearch>(new GuideSearch(), 'createdDate');
        tableSearch.search.accountId = this.accountId;
        tableSearch.search.guideType = this.guideType;

        // Get all guides for this account and guide type
        this.guideService.getAllAtOnce(tableSearch).subscribe((tableData: NzTableData<Guide>) => {
            this.allGuides = tableData.data;
            if (this.allGuides.length > 0) {
                // Select the most recent guide by default
                this.selectedGuideId = this.allGuides[this.allGuides.length - 1].id;
                this.onGuideVersionChange(this.selectedGuideId);
            } else {
                // No guides exist - trigger empty state
                this.guide = null;
                this.selectedGuideId = null;
                this.checkDataLoaded();
            }
        });
    }

    private checkDataLoaded(): void {
        // Templates and guide template must be loaded
        const templatesLoaded = this.originalSectionTemplates.length > 0 && !!this.guideTemplate;

        if (templatesLoaded) {
            if (this.allGuides.length === 0) {
                // No guides exist - show empty state
                this.dataLoaded = true;
                this.guide = null;
                this.navigator = null;
            } else if (this.guide) {
                // Guide exists - initialize normally
                this.dataLoaded = true;
                if (Object.keys(this.sectionTemplateMap).length > 0) {
                    this.navigator = new GuideNavigator(this.guide, this.sectionTemplateMap);
                }
                this.onHomeClick(); // Navigate to home section by default
            }
        }
    }

    createGuide(): void {
        const accountId = this.authService.getAccountId();
        this.guideService.createGuideByAccountAndType(accountId, this.guideType).subscribe((newGuide: Guide) => {
            this.allGuides.push(newGuide);
            this.selectedGuideId = newGuide.id;
            this.onGuideVersionChange(newGuide.id);
        });
    }

    editGuideName(): void {
        if (!this.guide) return;

        // Initialize the editing name with current guide name
        this.editingGuideName = this.guide.name;

        this.editNameModalRef = this.modalService.create({
            nzTitle: 'Edit Poster Name',
            nzContent: this.tplEditGuideName,
            nzFooter: [
                {
                    label: 'Cancel',
                    onClick: () => this.editNameModalRef?.destroy(),
                },
                {
                    label: 'Save',
                    type: 'primary',
                    disabled: () => !this.editingGuideName.trim(),
                    onClick: () => this.saveGuideName(),
                },
            ],
        });
    }

    private saveGuideName(): void {
        if (!this.guide || !this.editingGuideName.trim()) return;

        const updatedGuide = { ...this.guide };
        updatedGuide.name = this.editingGuideName.trim();

        this.guideService.update(this.guide.id, updatedGuide).subscribe({
            next: (savedGuide: Guide) => {
                // Update the current guide
                this.guide = savedGuide;

                // Update the guide in the allGuides array
                const guideIndex = this.allGuides.findIndex(g => g.id === savedGuide.id);
                if (guideIndex !== -1) {
                    this.allGuides[guideIndex] = savedGuide;
                }

                // Close modal and show success message
                this.editNameModalRef?.destroy();
                this.notification.success('Success', 'Poster name updated successfully');

                // Trigger UI update
                this.cdr.detectChanges();
            },
            error: error => {
                console.error('Error updating poster name:', error);
                this.notification.error('Error', 'Failed to update poster name');
            },
        });
    }

    deleteGuide(): void {
        if (!this.guide) return;

        const guideName = this.guide.name;

        this.modalService.confirm({
            nzTitle: 'Delete Poster',
            nzContent: `Are you sure you want to delete "${guideName}"? This action cannot be undone.`,
            nzOkText: 'Delete',
            nzOkDanger: true,
            nzOnOk: () => {
                return new Promise((resolve, reject) => {
                    this.guideService.delete(this.guide!.id).subscribe({
                        next: () => {
                            // Remove guide from allGuides array
                            this.allGuides = this.allGuides.filter(g => g.id !== this.guide!.id);

                            // Select another guide if available, otherwise reset
                            if (this.allGuides.length > 0) {
                                // Select the most recent guide
                                this.selectedGuideId = this.allGuides[this.allGuides.length - 1].id;
                                this.onGuideVersionChange(this.selectedGuideId);
                            } else {
                                // No guides left - reset to empty state
                                this.guide = null;
                                this.selectedGuideId = null;
                                this.navigator = null;
                                this.dataLoaded = true;
                            }

                            this.notification.success('Success', 'Poster deleted successfully');
                            this.cdr.detectChanges();
                            resolve();
                        },
                        error: error => {
                            console.error('Error deleting poster:', error);
                            this.notification.error('Error', 'Failed to delete poster');
                            reject();
                        },
                    });
                });
            },
        });
    }

    onGuideVersionChange(guideId: number): void {
        const selectedGuide = this.allGuides.find(guide => guide.id === guideId);
        if (selectedGuide) {
            this.guide = selectedGuide;
            this.checkDataLoaded();
        }
    }

    onHomeClick(): void {
        if (this.navigator) {
            this.navigator.goToHome();
        }
    }

    onPreviousClick(): void {
        if (this.navigator) {
            this.navigator.goToPrevious();
        }
    }

    onNextClick(): void {
        if (this.navigator) {
            this.navigator.goToNext();
        }
    }

    onSectionClick(index: number): void {
        if (this.navigator) {
            this.navigator.goToSection(index);
        }
    }

    onSectionUpdate(section: GuideSection): void {
        if (!this.guide) return;

        // update the section in the guide object
        const sectionIndex = this.guide.sections.findIndex(s => s.id === section.id);
        if (sectionIndex !== -1) {
            this.guide.sections[sectionIndex] = section;
        }

        this.guideService.update(this.guide?.id, this.guide).subscribe((updatedGuide: Guide) => {
            this.guide = updatedGuide;
            // update all guides
            const guideIndex = this.allGuides.findIndex(g => g.id === updatedGuide.id);
            if (guideIndex !== -1) {
                this.allGuides[guideIndex] = updatedGuide;
            }
            if (this.navigator) {
                this.navigator.updateSection(section);
            }
        });
    }

    onSectionListUpdated(guide: Guide) {
        this.guide = guide;

        this.guideService.update(this.guide?.id, this.guide).subscribe((updatedGuide: Guide) => {
            this.guide = updatedGuide;
            // update all guides
            const guideIndex = this.allGuides.findIndex(g => g.id === updatedGuide.id);
            if (guideIndex !== -1) {
                this.allGuides[guideIndex] = updatedGuide;
            }

            // Reinitialize navigator with updated guide
            if (this.guide && Object.keys(this.sectionTemplateMap).length > 0) {
                this.navigator = new GuideNavigator(this.guide, this.sectionTemplateMap);
            }

            // Trigger UI update
            this.cdr.detectChanges();
        });
    }

    hasSelectedSection(): boolean {
        return !!this.navigator?.currentSection;
    }

    getCurrentViewerType(): EditorTypes {
        return this.navigator?.getCurrentViewerType() || EditorTypes.ContentPage;
    }

    getGuideConfiguration(section: GuideSection): GuideConfigurationSection | undefined {
        const guideConfiguration = this.guideTemplate?.configuration.sections.find(s => s.id === section.sectionId);
        return guideConfiguration;
    }

    isPreviousDisabled(): boolean {
        return this.navigator?.currentSectionIndex === -1;
    }

    isNextDisabled(): boolean {
        // Next button should never be disabled
        return false;
    }

    getNextButtonText(): string {
        if (!this.navigator) return 'Next';
        return this.navigator.canGoNext() ? 'Next' : 'Finish';
    }

    downloadGuide(): void {
        if (!this.guide) return;

        this.isDownloading = true;

        this.guideService.downloadPdf(this.guide.id).subscribe({
            next: blob => {
                SaveAsHelper.pdf(blob, 'School_Emergency_Reference_Guide.pdf');
                this.isDownloading = false;
            },
            error: error => {
                console.error('Error downloading guide:', error);
                this.isDownloading = false;
            },
        });
    }

    generateAllPosters(): void {
        if (!this.guide) return;

        this.isGeneratingPosters = true;

        this.guideService.downloadAllPosters(this.guide.id).subscribe({
            next: blob => {
                SaveAsHelper.zip(blob, 'Classroom_Posters.zip');
                this.isGeneratingPosters = false;
                this.notification.success('Success', 'All classroom posters have been generated and downloaded successfully');
            },
            error: error => {
                console.error('Error generating posters:', error);
                const errorMessage = error?.error?.message || 'Failed to generate classroom posters';
                this.notification.error('Error', errorMessage);
                this.isGeneratingPosters = false;
            },
        });
    }
}
