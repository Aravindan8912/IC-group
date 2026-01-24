import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AccountService } from '../account/account.service';
import { Account } from '../models/account';
import { IFilePathDto } from '../models/file';
import { SafetyCommitteeMinute } from '../models/safety-committee-minute';
import { FileHelper } from '../utilities/file.helper';
import { NumberHelper } from '../utilities/number.helper';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { SafetyCommitteeMinuteService } from './safety-committee-minute.service';

@Component({
    templateUrl: './safety-committee-minute-view.component.html',
})
export class SafetyCommitteeMinuteViewComponent implements OnInit {
    minute: SafetyCommitteeMinute | null = null;
    account: Account | null = null;
    private accountId = 0;
    private id = 0;

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private accountService: AccountService,
        private minuteService: SafetyCommitteeMinuteService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.id = NumberHelper.toNumber(this.activatedRoute.snapshot.params['minuteId']) || 0;
    }

    ngOnInit(): void {
        forkJoin([this.accountService.get(this.accountId), this.minuteService.get(this.id)]).subscribe({
            next: ([account, minute]) => {
                this.account = account;
                this.minute = minute;
            },
        });
    }

    onDownloadFile(filePath: string): void {
        this.minuteService.getMinuteFile({ path: filePath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(filePath) || 'minute');
        });
    }

    edit(): void {
        this.router.navigate(['../../', 'edit', this.id], { relativeTo: this.activatedRoute });
    }

    close(): void {
        this.router.navigate(['../../', 'minutes'], { relativeTo: this.activatedRoute });
    }
}
