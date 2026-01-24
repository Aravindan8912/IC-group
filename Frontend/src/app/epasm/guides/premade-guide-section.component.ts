import { Component, Input, OnInit } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { PremadeGuide, PremadeGuideSearch } from 'src/app/models/premade-guide';
import { GuideTypes } from 'src/app/models/types/guides.type';
import { NzTableSearch } from 'src/app/utilities/nz-table.adapter';
import { PremadeGuideService } from './premade-guide.service';
import { PremadeGuideUploadComponent } from './premade-guide-upload.component';
import { SaveAsHelper } from 'src/app/utilities/save-as.helper';
import { FileHelper } from 'src/app/utilities/file.helper';
import { IFilePathDto } from 'src/app/models/file';

@Component({
    selector: 'app-premade-guide-section',
    templateUrl: './premade-guide-section.component.html',
})
export class PremadeGuideSectionComponent implements OnInit {
    @Input() accountId!: number;
    @Input() guideType!: GuideTypes;
    @Input() title = 'Completed Guides';
    @Input() itemLabel = 'guide'; // 'guide' or 'poster'

    allPremadeGuides: PremadeGuide[] = [];
    selectedPremadeGuide: PremadeGuide | null = null;
    isPremadeGuideLoading = false;

    constructor(
        private premadeGuideService: PremadeGuideService,
        private modalService: NzModalService,
        private notification: NzNotificationService
    ) {}

    ngOnInit(): void {
        this.loadPremadeGuides();
    }

    private loadPremadeGuides(): void {
        const tableSearch = new NzTableSearch<PremadeGuideSearch>(new PremadeGuideSearch(), 'createdDate', 'DESC');
        tableSearch.search.accountId = this.accountId;
        tableSearch.search.guideType = this.guideType;
        this.premadeGuideService.getAllAtOnce(tableSearch).subscribe(premadeGuides => {
            this.allPremadeGuides = premadeGuides.data;
        });
    }

    uploadPremadeGuide(): void {
        const modal = this.modalService.create({
            nzTitle: `Upload Premade ${this.itemLabelCapitalized}`,
            nzContent: PremadeGuideUploadComponent,
            nzData: {
                accountId: this.accountId,
                guideType: this.guideType,
            },
            nzWidth: 600,
            nzFooter: null,
        });

        modal.afterClose.subscribe(result => {
            if (result && result.success) {
                // Reload premade guides list
                this.loadPremadeGuides();
            }
        });
    }

    downloadPremadeGuide(): void {
        if (!this.selectedPremadeGuide) {
            this.notification.warning('Warning', `Please select a completed ${this.itemLabel} first`);
            return;
        }

        this.isPremadeGuideLoading = true;
        this.premadeGuideService.downloadPdf({ path: this.selectedPremadeGuide.filePath }).subscribe({
            next: (path: IFilePathDto) => {
                SaveAsHelper.triggerHiddenDownload(path.path, FileHelper.getFilenameFromUrl(path.path) || 'attachment');
                this.isPremadeGuideLoading = false;
            },
            error: error => {
                console.error(`Error downloading ${this.itemLabel}:`, error);
                this.isPremadeGuideLoading = false;
            },
        });
    }

    deletePremadeGuide(): void {
        if (!this.selectedPremadeGuide) {
            this.notification.warning('Warning', `Please select a completed ${this.itemLabel} first`);
            return;
        }

        this.modalService.confirm({
            nzTitle: `Delete Completed ${this.itemLabelCapitalized}`,
            nzContent: `Are you sure you want to delete "${this.selectedPremadeGuide.name}"? This action cannot be undone.`,
            nzOkText: 'Delete',
            nzOkDanger: true,
            nzOnOk: () => {
                return new Promise((resolve, reject) => {
                    this.premadeGuideService.delete(this.selectedPremadeGuide!.id).subscribe({
                        next: () => {
                            this.notification.success('Success', `Completed ${this.itemLabel} deleted successfully`);
                            this.selectedPremadeGuide = null;
                            this.loadPremadeGuides();
                            resolve();
                        },
                        error: error => {
                            console.error(`Error deleting ${this.itemLabel}:`, error);
                            this.notification.error('Error', `Failed to delete completed ${this.itemLabel}`);
                            reject();
                        },
                    });
                });
            },
        });
    }

    get itemLabelCapitalized(): string {
        return this.itemLabel.charAt(0).toUpperCase() + this.itemLabel.slice(1);
    }
}
