import { Component, OnInit } from '@angular/core';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { GuideSectionTemplate, GuideSectionTemplateSearch } from '../../models/guide-template';
import { GuideSectionTemplateService } from './guide-section-template.service';
import { GuideTypes, EditorTypes } from '../../models/types/guides.type';
import { ContentPageViewerAdminComponent } from './viewers/content-page-viewer-admin.component';
import { ContentPageEditorAdminComponent } from './editor/content-page-editor-admin.component';
import { NzTableSearch } from '../../utilities/nz-table.adapter';
import { EmergencyMapContentPageViewerAdminComponent } from './viewers/em-content-page-viewer-admin.component';
import { EmergencyMapContentPageEditorAdminComponent } from './editor/em-content-page-editor-admin.component';
import { ParentEmergencyContentPageViewerAdminComponent } from './viewers/pe-content-page-viewer-admin.component';
import { ParentEmergencyContentPageEditorAdminComponent } from './editor/pe-content-page-editor-admin.component';

@Component({
    selector: 'app-guide-section-templates-list',
    templateUrl: './guide-section-templates-list.component.html',
})
export class GuideSectionTemplatesListComponent implements OnInit {
    GuideTypes = GuideTypes;
    EditorTypes = EditorTypes;

    // Table properties
    tableData: GuideSectionTemplate[] = [];
    tableLoading = false;

    // Search properties
    tableSearch = new NzTableSearch<GuideSectionTemplateSearch>(new GuideSectionTemplateSearch(), 'name');
    selectedGuideType?: GuideTypes;

    constructor(
        private guideSectionTemplateService: GuideSectionTemplateService,
        private modalService: NzModalService,
        private notification: NzNotificationService
    ) {}

    ngOnInit(): void {
        this.refresh();
    }

    refresh(): void {
        this.tableLoading = true;

        // Apply guide type filter if selected
        if (this.selectedGuideType) {
            this.tableSearch.search.guideType = this.selectedGuideType;
        } else {
            this.tableSearch.search.guideType = undefined;
        }

        // Only show ContentPage templates for now
        this.tableSearch.search.editorTypes = [
            EditorTypes.ContentPage,
            EditorTypes.EmergencyMapContentPage,
            EditorTypes.ParentEmergencyContentPage,
        ];

        this.guideSectionTemplateService.getAllAtOnce(this.tableSearch).subscribe({
            next: response => {
                this.tableData = response.data;
                this.tableLoading = false;
            },
            error: error => {
                this.notification.error('Error', 'Failed to load templates: ' + error.message);
                this.tableLoading = false;
            },
        });
    }

    onSearchClicked(): void {
        this.refresh();
    }

    onResetClicked(): void {
        this.tableSearch.search = new GuideSectionTemplateSearch();
        this.selectedGuideType = undefined;
        this.refresh();
    }

    onGuideTypeChange(guideType?: GuideTypes): void {
        this.selectedGuideType = guideType;
        this.refresh();
    }

    getEditorTypeName(editorType: EditorTypes): string {
        switch (editorType) {
            case EditorTypes.CoverPage:
                return 'Cover Page';
            case EditorTypes.ContentPage:
                return 'Content Page';
            case EditorTypes.MapPage:
                return 'Map Page';
            case EditorTypes.EmergencyNumbersPage:
                return 'Emergency Numbers Page';
            case EditorTypes.EmergencySignals:
                return 'Emergency Signals';
            case EditorTypes.SertChart:
                return 'SERT Chart';
            case EditorTypes.EmergencyMapPosterPage:
                return 'Emergency Map Poster';
            case EditorTypes.EmergencyMapContentPage:
                return 'Emergency Map Content Page';
            case EditorTypes.ParentEmergencyCoverPage:
                return 'Parent Emergency Cover Page';
            case EditorTypes.ParentEmergencyContentPage:
                return 'Parent Emergency Content Page';
            default:
                return 'Unknown';
        }
    }

    viewTemplate(template: GuideSectionTemplate): void {
        const modalRef: NzModalRef = this.modalService.create({
            nzTitle: `View Template - ${template.name}`,
            nzContent: this.getViewerTemplate(template.editorType),
            nzWidth: '80%',
            nzData: {
                template: template,
            },
            nzFooter: [
                {
                    label: 'Close',
                    type: 'default',
                    onClick: () => modalRef.destroy(),
                },
            ],
        });
    }

    editTemplate(template: GuideSectionTemplate, sectionType: 'front' | 'back' = 'front'): void {
        const modalRef: NzModalRef = this.modalService.create({
            nzTitle: `Edit Template - ${template.name}`,
            nzContent: this.getEditorTemplate(template.editorType),
            nzWidth: '80%',
            nzData: {
                template: template,
                sectionType: sectionType,
            },
            nzFooter: null,
        });

        const instance = modalRef.getContentComponent();
        instance.templateChange.subscribe((updatedTemplate: GuideSectionTemplate | undefined) => {
            if (updatedTemplate === undefined) {
                modalRef.destroy();
                return;
            }

            // Save the updated template
            this.guideSectionTemplateService.update(template.id, updatedTemplate).subscribe({
                next: () => {
                    this.notification.success('Success', 'Template updated successfully');
                    this.refresh();
                    modalRef.destroy();
                },
                error: error => {
                    this.notification.error('Error', 'Failed to update template: ' + error.message);
                },
            });
        });
    }

    getViewerTemplate(editorType: EditorTypes): any {
        switch (editorType) {
            case EditorTypes.ContentPage:
                return ContentPageViewerAdminComponent;
            case EditorTypes.EmergencyMapContentPage:
                return EmergencyMapContentPageViewerAdminComponent;
            case EditorTypes.ParentEmergencyContentPage:
                return ParentEmergencyContentPageViewerAdminComponent;
            default:
                return undefined; // No viewer available for this type
        }
    }

    getEditorTemplate(editorType: EditorTypes): any {
        switch (editorType) {
            case EditorTypes.ContentPage:
                return ContentPageEditorAdminComponent;
            case EditorTypes.EmergencyMapContentPage:
                return EmergencyMapContentPageEditorAdminComponent;
            case EditorTypes.ParentEmergencyContentPage:
                return ParentEmergencyContentPageEditorAdminComponent;
            default:
                return undefined; // No editor available for this type
        }
    }
}
