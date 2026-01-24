import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormGroup, FormBuilder, NgForm } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AccountService } from '../account/account.service';
import { Account } from '../models/account';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NzTableSearch, NzTableData } from '../utilities/nz-table.adapter';
import { DrillRecordService } from './drill-record.service';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { DrillType, CohortName } from '../models/drill-record';
import { RosterService } from '../roster/roster.service';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { differenceInMinutes, format, formatISO } from 'date-fns';
import * as urls from '../utilities/urls';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { FileHelper } from '../utilities/file.helper';
import { IFilePathDto } from '../models/file';
import { Subscription, forkJoin, of } from 'rxjs';
import { DrillTypeService } from '../shared/services/drill-type.service';
import { CohortNameService } from '../shared/services/cohort-name.service';
import { Assert } from '../utilities/assert';
import { NumberHelper } from '../utilities/number.helper';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
    templateUrl: './drill-record-form.component.html',
})
export class DrillRecordFormComponent implements OnInit {
    @ViewChild('tplDrillTypeForm') tplDrillTypeForm!: TemplateRef<object>;
    @ViewChild('drillTypeForm', { static: false }) drillTypeForm!: NgForm;
    @ViewChild('tplCohortNameForm') tplCohortNameForm!: TemplateRef<object>;
    @ViewChild('cohortNameForm', { static: false }) cohortNameForm!: NgForm;

    drillForm!: FormGroup;
    tableSearchAU!: NzTableSearch<AccountUserSearch>;
    tableDataAU: NzTableData<AccountUser> = new NzTableData<AccountUser>();
    account: Account | null = null;
    attachmentUploadUrl = urls.DrillRecordUrls.uploadAtachment;
    drillTypes: DrillType[] = [];
    drillType: DrillType = new DrillType();
    cohortNames: CohortName[] = [];
    cohortName: CohortName = new CohortName();
    calculatedDuration = 0;
    calculatedTimeTo50Feet = 0;
    defaultOpenValue = new Date(new Date().setHours(0, 0, 0, 0)); // Current date with 00:00:00
    private modalRefMT: NzModalRef | null = null;
    private modalRefMTS: Subscription | null = null;
    private drillTypeFormS: Subscription | null | undefined = null;
    private modalRefCN: NzModalRef | null = null;
    private modalRefCNS: Subscription | null = null;
    private cohortNameFormS: Subscription | null | undefined = null;
    private accountId = 0;
    private id = 0;

    get isFireDrill(): boolean {
        // Check if the selected drill type group name is 'Fire'
        const selectedDrillTypeId = this.drillForm.controls['drillTypeId'].value;
        const selectedDrillType = this.drillTypes.find(dt => dt.id === selectedDrillTypeId);
        return selectedDrillType ? selectedDrillType.groupName === 'Fire' : false;
    }

    constructor(
        private fb: FormBuilder,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: DrillRecordService,
        private accountService: AccountService,
        private rosterService: RosterService,
        private drillTypeService: DrillTypeService,
        private cohortNameService: CohortNameService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.id = NumberHelper.toNumber(this.activatedRoute.snapshot.params['drillId']) || 0;
        this.drillForm = this.fb.group({
            id: [null],
            accountId: [this.accountId],
            drillTypeId: [null],
            cohortNameId: [null],
            completedBy: [[]],
            trainTheTrainers: [[]],
            completedDate: [null],
            startTime: [null],
            endTime: [null],
            timeTo50Feet: [null],
            score: [null],
            attachments: [[]],
            proceduralChanges: [''],
            comments: [''],
        });

        // Add listeners for start and end time changes to calculate duration
        this.drillForm.get('startTime')?.valueChanges.subscribe(() => {
            this.calculateDuration();
            this.calculateTimeTo50Feet();
        });

        this.drillForm.get('endTime')?.valueChanges.subscribe(() => {
            this.calculateDuration();
        });

        this.drillForm.get('timeTo50Feet')?.valueChanges.subscribe(() => {
            this.calculateTimeTo50Feet();
        });
    }

    ngOnInit(): void {
        this.tableSearchAU = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        this.refreshUserSearch();
        forkJoin([
            this.drillTypeService.getAllAtOnce(),
            this.cohortNameService.getAllAtOnce(),
            this.accountService.get(this.accountId),
            Assert.isPositiveNumber(this.id) ? this.service.get(this.id) : of(null),
        ]).subscribe({
            next: ([nzDrillTypes, nzCohortNames, account, drill]) => {
                // Use drill types in original order from API
                this.drillTypes = nzDrillTypes.data;
                this.cohortNames = nzCohortNames.data;

                this.account = account;
                if (drill) {
                    this.drillForm.patchValue(drill);
                }
            },
        });
    }

    // Check if this is the first item we've seen with this group name
    isFirstInGroup(drillType: DrillType): boolean {
        // If its group name is empty, it's not part of a group
        if (drillType.groupName === '') {
            return false;
        }

        // Find the first drill type with this group name in the array
        const firstInGroup = this.drillTypes.find(dt => dt.groupName === drillType.groupName);

        // Return true only if this is the first occurrence
        return firstInGroup?.id === drillType.id;
    }

    // Get all drill types with the given group name, preserving their original order
    getDrillTypesInGroup(groupName: string): DrillType[] {
        return this.drillTypes.filter(dt => dt.groupName === groupName);
    }

    onDrillTypeChanged(drillTypeId: number): void {
        if (drillTypeId == -1) {
            this.drillType = new DrillType();
            if (this.modalRefMTS) {
                this.modalRefMTS.unsubscribe();
            }
            this.modalRefMT = this.modalService.create({
                nzTitle: 'Drill Type',
                nzContent: this.tplDrillTypeForm,
                nzOkText: 'Add',
                nzOkDisabled: true,
                nzOnOk: () => {
                    return this.drillTypeService.create(this.drillType).subscribe((savedDrillType: DrillType) => {
                        this.drillTypes.push(savedDrillType);
                        this.drillForm.controls['drillTypeId'].patchValue(savedDrillType.id);
                        return true;
                    });
                },
            });
            this.modalRefMTS = this.modalRefMT.afterOpen.subscribe(() => {
                if (this.drillTypeFormS) {
                    this.drillTypeFormS.unsubscribe();
                }
                this.drillTypeFormS = this.drillTypeForm.valueChanges?.subscribe(() => {
                    if (this.modalRefMT) {
                        this.modalRefMT?.updateConfig({
                            nzOkDisabled: this.drillTypeForm.valid !== true,
                        });
                    }
                });
            });
        }
    }

    onCohortNameChanged(cohortNameId: number): void {
        if (cohortNameId == -1) {
            this.cohortName = new CohortName();
            if (this.modalRefCNS) {
                this.modalRefCNS.unsubscribe();
            }
            this.modalRefCN = this.modalService.create({
                nzTitle: 'Cohort Name',
                nzContent: this.tplCohortNameForm,
                nzOkText: 'Add',
                nzOkDisabled: true,
                nzOnOk: () => {
                    return this.cohortNameService.create(this.cohortName).subscribe((savedCohortName: CohortName) => {
                        this.cohortNames.push(savedCohortName);
                        this.drillForm.controls['cohortNameId'].patchValue(savedCohortName.id);
                        return true;
                    });
                },
            });
            this.modalRefCNS = this.modalRefCN.afterOpen.subscribe(() => {
                if (this.cohortNameFormS) {
                    this.cohortNameFormS.unsubscribe();
                }
                this.cohortNameFormS = this.cohortNameForm.valueChanges?.subscribe(() => {
                    if (this.modalRefCN) {
                        this.modalRefCN?.updateConfig({
                            nzOkDisabled: this.cohortNameForm.valid !== true,
                        });
                    }
                });
            });
        }
    }

    refreshUserSearch(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearchAU.pageIndex = 1;
        }
        this.tableSearchAU.search.accountId = this.accountId;
        this.rosterService.getAll(this.tableSearchAU).subscribe((tableData: NzTableData<AccountUser>) => {
            this.tableDataAU = tableData;
        });
    }

    deleteAttachment = (attachmentPath: string): void => {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the attachment?',
            nzOnOk: () => {
                this.service.deleteAttachmentFile({ path: attachmentPath }).subscribe(() => {
                    const attachments = this.drillForm.controls['attachments'].value || [];
                    const index = attachments.indexOf(attachmentPath);
                    if (index > -1) {
                        attachments.splice(index, 1);
                    }
                    this.drillForm.controls['attachments'].patchValue(attachments);
                });
            },
        });
    };

    calculateDuration(): void {
        const startTime = this.drillForm.get('startTime')?.value;
        const endTime = this.drillForm.get('endTime')?.value;

        if (startTime && endTime) {
            this.calculatedDuration = differenceInMinutes(endTime, startTime);
            if (this.calculatedDuration < 0) {
                // Handle case where end time is on the next day
                this.calculatedDuration += 24 * 60; // Add 24 hours in minutes
            }
        } else {
            this.calculatedDuration = 0;
        }
    }

    calculateTimeTo50Feet(): void {
        const startTime = this.drillForm.get('startTime')?.value;
        const timeTo50Feet = this.drillForm.get('timeTo50Feet')?.value;

        if (startTime && timeTo50Feet) {
            this.calculatedTimeTo50Feet = differenceInMinutes(timeTo50Feet, startTime);
            if (this.calculatedTimeTo50Feet < 0) {
                // Handle case where end time is on the next day
                this.calculatedTimeTo50Feet += 24 * 60; // Add 24 hours in minutes
            }
        } else {
            this.calculatedTimeTo50Feet = 0;
        }
    }

    onDownloadFile = (attachmentPath: string): void => {
        this.service.getAttachmentFile({ path: attachmentPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(attachmentPath) || 'attachment');
        });
    };

    save(): void {
        CommonFunctions.markFormGroupAsDirty(this.drillForm);
        if (!this.drillForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }

        const drillRecord = this.drillForm.value;
        drillRecord.completedDate = Assert.isDate(drillRecord.completedDate)
            ? formatISO(drillRecord.completedDate, { representation: 'date' }) + 'T00:00:00Z'
            : null;
        drillRecord.startTime = Assert.isDate(drillRecord.startTime) ? format(drillRecord.startTime, 'HH:mm:00') : null;
        drillRecord.endTime = Assert.isDate(drillRecord.endTime) ? format(drillRecord.endTime, 'HH:mm:00') : null;
        drillRecord.timeTo50Feet = Assert.isDate(drillRecord.timeTo50Feet) ? format(drillRecord.timeTo50Feet, 'HH:mm:00') : null;
        drillRecord.drillType = this.drillTypes.find(dt => dt.id === drillRecord.drillTypeId);
        drillRecord.cohortName = this.cohortNames.find(cn => cn.id === drillRecord.cohortNameId);

        const observable = Assert.isPositiveNumber(this.id) ? this.service.update(this.id, drillRecord) : this.service.create(drillRecord);

        observable.subscribe({
            next: () => {
                this.message.success(Messages.drillRecordMinuteSaveSuccess, '', {
                    nzKey: 'key',
                });

                this.cancel();
            },
            error: error => CommonFunctions.setFormError(error, this.drillForm),
        });
    }

    cancel(): void {
        if (Assert.isPositiveNumber(this.id)) {
            this.router.navigate(['../../', 'list'], { relativeTo: this.activatedRoute });
        } else {
            this.router.navigate(['../', 'list'], { relativeTo: this.activatedRoute });
        }
    }
}
