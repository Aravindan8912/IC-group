import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { SafetyStar, SafetyStarSearch, SafetyStarModalData } from '../models/safety-star';
import { SafetyStarService } from './safety-star.service';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { NzModalService } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { SafetyStarFormComponent } from './safety-star-form.component';
import { Messages } from '../utilities/message';

@Component({
    selector: 'app-safety-star-awards',
    templateUrl: './safety-star-awards.component.html',
})
export class SafetyStarAwardsComponent implements OnInit, OnChanges {
    @Input() awardedToId!: number;
    @Input() accountId!: number;
    @Input() canAdd = false;
    @Input() canEdit = false;
    @Input() canDelete = false;

    awards: SafetyStar[] = [];
    loading = false;

    constructor(
        private safetyStarService: SafetyStarService,
        private modalService: NzModalService,
        private message: NzNotificationService
    ) {}

    ngOnInit(): void {
        this.loadAwards();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['awardedToId'] && !changes['awardedToId'].firstChange) {
            this.loadAwards();
        }
    }

    loadAwards(): void {
        if (!this.awardedToId) {
            this.awards = [];
            return;
        }

        const tableSearch = new NzTableSearch<SafetyStarSearch>(new SafetyStarSearch(), 'dateAwarded', 'DESC');
        tableSearch.search.awardedToId = this.awardedToId;
        this.loading = true;
        this.safetyStarService.getAllAtOnce(tableSearch).subscribe({
            next: response => {
                this.awards = response.data;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    downloadAward(award: SafetyStar, event?: Event): void {
        if (event) {
            event.stopPropagation();
        }
        this.safetyStarService.downloadFile(award.id).subscribe({
            next: (blob: Blob) => {
                SaveAsHelper.pdf(blob, 'SafetyStarAward.pdf');
            },
            error: error => {
                console.error('Error downloading safety star:', error);
            },
        });
    }

    editAward(award: SafetyStar, event: Event): void {
        event.stopPropagation();
        const modalRef = this.modalService.create<SafetyStarFormComponent, SafetyStarModalData, SafetyStar>({
            nzTitle: 'Edit Safety Star',
            nzContent: SafetyStarFormComponent,
            nzData: {
                accountId: award.accountId,
                safetyStar: award,
                lockAwardedToId: true,
            },
            nzFooter: null,
        });
        modalRef.afterClose.subscribe((updatedAward: SafetyStar | undefined) => {
            if (updatedAward) {
                this.loadAwards();
            }
        });
    }

    addAward(): void {
        const modalRef = this.modalService.create<SafetyStarFormComponent, SafetyStarModalData, SafetyStar>({
            nzTitle: 'Add Safety Star',
            nzContent: SafetyStarFormComponent,
            nzData: {
                accountId: this.accountId,
                safetyStar: null,
                awardedToId: this.awardedToId,
                lockAwardedToId: true,
            },
            nzFooter: null,
        });
        modalRef.afterClose.subscribe((newAward: SafetyStar | undefined) => {
            if (newAward) {
                this.loadAwards();
            }
        });
    }

    deleteAward(award: SafetyStar): void {
        this.safetyStarService.delete(award.id).subscribe({
            next: () => {
                this.message.success(Messages.safetyStarDeactivateSuccess, '', {
                    nzKey: 'key',
                });
                this.loadAwards();
            },
            error: () => {
                this.message.error(Messages.error, '', {
                    nzKey: 'key',
                });
            },
        });
    }
}
