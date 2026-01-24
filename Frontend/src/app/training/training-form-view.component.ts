import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AccountService } from '../account/account.service';
import { Account } from '../models/account';
import { IFilePathDto } from '../models/file';
import { Training, TrainingParticipant } from '../models/training';
import { FileHelper } from '../utilities/file.helper';
import { NumberHelper } from '../utilities/number.helper';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { TrainingService } from './training.service';
import { Assert } from '../utilities/assert';

@Component({
    templateUrl: './training-form-view.component.html',
})
export class TrainingFormViewComponent implements OnInit {
    training: Training | null = null;
    account: Account | null = null;
    isForClient = false;
    private parentAccountId = 0;
    private accountId = 0;
    private id = 0;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private accountService: AccountService,
        private trainingService: TrainingService
    ) {
        this.parentAccountId = NumberHelper.toNumber(this.activatedRoute.parent?.parent?.snapshot.params['clientId']) || 0;
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.id = NumberHelper.toNumber(this.activatedRoute.snapshot.params['trainingId']) || 0;
        this.isForClient = this.accountId === 0;
    }

    ngOnInit(): void {
        const accountIdToLoad = this.isForClient ? this.parentAccountId : this.accountId;

        forkJoin([this.accountService.get(accountIdToLoad), this.trainingService.get(this.id)]).subscribe({
            next: ([account, training]) => {
                this.account = account;
                this.training = training;
            },
        });
    }

    onDownloadFile(attachmentPath: string): void {
        this.trainingService.getAttachmentFile({ path: attachmentPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(attachmentPath) || 'attachment');
        });
    }

    edit(): void {
        this.router.navigate(['../../', 'edit', this.id], { relativeTo: this.activatedRoute });
    }

    close(): void {
        this.router.navigate(['../../', 'list'], { relativeTo: this.activatedRoute });
    }

    showLink(participant: TrainingParticipant): boolean {
        return (this.isForClient === true || participant.accountId === this.accountId) && Assert.isPositiveNumber(participant.userId || 0);
    }

    getParticipantLink(participant: TrainingParticipant): string {
        if (this.isForClient) {
            return `/ic-group/clients/${this.parentAccountId}/schools/${participant.accountId}/roster/view/${participant.userId}`;
        } else {
            return `../../../roster/view/${participant.userId}`;
        }
    }
}
