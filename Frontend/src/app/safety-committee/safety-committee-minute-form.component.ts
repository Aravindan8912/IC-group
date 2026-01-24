import { Component, OnInit } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AccountService } from '../account/account.service';
import { Account } from '../models/account';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NzTableSearch, NzTableData } from '../utilities/nz-table.adapter';
import { SafetyCommitteeMinuteService } from './safety-committee-minute.service';
import { NzModalService } from 'ng-zorro-antd/modal';
import { SafetyCommitteeMinuteAttendee } from '../models/safety-committee-minute';
import { RosterService } from '../roster/roster.service';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import * as urls from '../utilities/urls';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { FileHelper } from '../utilities/file.helper';
import { IFilePathDto } from '../models/file';
import { formatISO } from 'date-fns';
import { Assert } from '../utilities/assert';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { forkJoin, of } from 'rxjs';

@Component({
    templateUrl: './safety-committee-minute-form.component.html',
})
export class SafetyCommitteeMinuteFormComponent implements OnInit {
    minuteForm!: FormGroup;
    tableSearchAU!: NzTableSearch<AccountUserSearch>;
    attendees: SafetyCommitteeMinuteAttendee[] = [];
    account: Account | null = null;
    minuteUploadUrl = urls.SafetyCommitteeMinuteUrls.uploadMinute;
    private accountId = 0;
    private id = 0;

    compareAttendees = (aOne: SafetyCommitteeMinuteAttendee, aTwo: SafetyCommitteeMinuteAttendee): boolean => {
        return aOne && aTwo && aOne.userId === aTwo.userId;
    };

    constructor(
        private fb: FormBuilder,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: SafetyCommitteeMinuteService,
        private accountService: AccountService,
        private rosterService: RosterService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.id = NumberHelper.toNumber(this.activatedRoute.snapshot.params['minuteId']) || 0;
        this.minuteForm = this.fb.group({
            id: [null],
            accountId: [this.accountId],
            attendees: [[]],
            meetingDate: [null],
            minutes: [[]],
            comments: [''],
        });
    }

    ngOnInit(): void {
        this.tableSearchAU = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        this.refreshUserSearch();
        forkJoin([
            this.accountService.get(this.accountId),
            Assert.isPositiveNumber(this.id) ? this.service.get(this.id) : of(null),
        ]).subscribe({
            next: ([account, minute]) => {
                this.account = account;
                if (minute) {
                    this.minuteForm.patchValue(minute);
                }
            },
        });
    }

    refreshUserSearch(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearchAU.pageIndex = 1;
        }
        this.tableSearchAU.search.accountId = this.accountId;
        this.rosterService.getAll(this.tableSearchAU).subscribe((tableData: NzTableData<AccountUser>) => {
            this.attendees = tableData.data.map(au => SafetyCommitteeMinuteAttendee.from(au));
        });
    }

    deleteMinute = (minutePath: string): void => {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the minute?',
            nzOnOk: () => {
                this.service.deleteMinuteFile({ path: minutePath }).subscribe(() => {
                    const minutes = this.minuteForm.controls['minutes'].value || [];
                    const index = minutes.indexOf(minutePath);
                    if (index > -1) {
                        minutes.splice(index, 1);
                    }
                    this.minuteForm.controls['minutes'].patchValue(minutes);
                });
            },
        });
    };

    onDownloadFile = (minutePath: string): void => {
        this.service.getMinuteFile({ path: minutePath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(minutePath) || 'minute');
        });
    };

    save(): void {
        CommonFunctions.markFormGroupAsDirty(this.minuteForm);
        if (!this.minuteForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }

        const minuteForm = this.minuteForm.value;
        minuteForm.meetingDate = Assert.isDate(minuteForm.meetingDate)
            ? formatISO(minuteForm.meetingDate, { representation: 'date' }) + 'T00:00:00Z'
            : null;

        const observable = Assert.isPositiveNumber(this.id) ? this.service.update(this.id, minuteForm) : this.service.create(minuteForm);

        observable.subscribe({
            next: () => {
                this.message.success(Messages.safetyCommitteeMinuteSaveSuccess, '', {
                    nzKey: 'key',
                });

                this.cancel();
            },
            error: error => CommonFunctions.setFormError(error, this.minuteForm),
        });
    }

    cancel(): void {
        if (Assert.isPositiveNumber(this.id)) {
            this.router.navigate(['../../', 'minutes'], { relativeTo: this.activatedRoute });
        } else {
            this.router.navigate(['../', 'minutes'], { relativeTo: this.activatedRoute });
        }
    }
}
