import { Component, OnInit } from '@angular/core';
import { DrillRecord, DrillType } from '../models/drill-record';
import { Account } from '../models/account';
import { AccountService } from '../account/account.service';
import { DrillRecordService } from './drill-record.service';
import { forkJoin } from 'rxjs';
import { IFilePathDto } from '../models/file';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { FileHelper } from '../utilities/file.helper';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { differenceInMinutes } from 'date-fns';

@Component({
    templateUrl: './drill-record-view.component.html',
})
export class DrillRecordViewComponent implements OnInit {
    drill: DrillRecord | null = null;
    account: Account | null = null;
    drillType: DrillType | null = null;
    calculatedDuration = 0;
    calculatedTimeTo50Feet = 0;
    isFireDrill = false;
    private accountId = 0;
    private id = 0;
    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private accountService: AccountService,
        private drillRecordService: DrillRecordService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.id = NumberHelper.toNumber(this.activatedRoute.snapshot.params['drillId']) || 0;
    }

    ngOnInit(): void {
        // Load account and drill type data
        forkJoin([this.accountService.get(this.accountId), this.drillRecordService.get(this.id)]).subscribe({
            next: ([account, drill]) => {
                this.account = account;
                this.drill = drill;
                if (this.drill?.drillTypeId) {
                    this.drillType = this.drill.drillType;
                }
                this.isFireDrill = this.drillType?.groupName === 'Fire';
                this.calculatedDuration =
                    this.drill?.startTime && this.drill?.endTime ? differenceInMinutes(this.drill.endTime, this.drill.startTime) : 0;
                this.calculatedTimeTo50Feet =
                    this.drill?.startTime && this.drill?.timeTo50Feet
                        ? differenceInMinutes(this.drill.timeTo50Feet, this.drill.startTime)
                        : 0;
            },
        });
    }

    onDownloadFile(attachmentPath: string): void {
        this.drillRecordService.getAttachmentFile({ path: attachmentPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(attachmentPath) || 'attachment');
        });
    }

    edit(): void {
        this.router.navigate(['../../', 'edit', this.id], { relativeTo: this.activatedRoute });
    }

    close(): void {
        this.router.navigate(['../../', 'list'], { relativeTo: this.activatedRoute });
    }
}
