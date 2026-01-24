import { Component, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { FormGroup, FormBuilder, NgForm } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { AccountService } from '../account/account.service';
import { Account, AccountSearch } from '../models/account';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NzTableSearch, NzTableData } from '../utilities/nz-table.adapter';
import { TrainingService } from './training.service';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { Training, TrainingParticipant } from '../models/training';
import { RosterService } from '../roster/roster.service';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { differenceInMinutes, format, formatISO } from 'date-fns';
import * as urls from '../utilities/urls';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { FileHelper } from '../utilities/file.helper';
import { IFilePathDto } from '../models/file';
import { BehaviorSubject, Subscription, debounceTime, filter, forkJoin, of, switchMap } from 'rxjs';
import { Assert } from '../utilities/assert';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { ParticipantsImportComponent } from './participants-import.component';
import { CertificationType } from '../models/certification-type';
import { CertificationTypeService } from '../shared/services/certificaiton-type.service';
import { StringMatcherService } from '../shared/services/string-matcher.service';

@Component({
    templateUrl: './training-form.component.html',
})
export class TrainingFormComponent implements OnInit, OnDestroy {
    @ViewChild('tplCertificationTypeForm') tplCertificationTypeForm!: TemplateRef<object>;
    @ViewChild('certificationTypeForm', { static: false }) certificationTypeForm!: NgForm;
    @ViewChild('tplLogsModal') tplLogsModal!: TemplateRef<object>;

    trainingForm!: FormGroup;
    tableSearchP!: NzTableSearch<AccountUserSearch>;
    tableDataP: NzTableData<AccountUser> = new NzTableData<AccountUser>();
    searchPChange$ = new BehaviorSubject({ keyword: '', similar: false });
    account: Account | null = null;
    linkingAccounts: Account[] = [];
    attachmentUploadUrl = urls.TrainingUrls.uploadAtachment;
    isForClient = false;
    calculatedDuration = 0;
    certificationTypes: CertificationType[] = [];
    certificationType = new CertificationType();
    similarCertificationTypes: CertificationType[] = [];
    validatedFiles: string[] = [];
    training: Training | null = null;
    defaultOpenValue = new Date(new Date().setHours(0, 0, 0, 0)); // Current date with 00:00:00
    private accountIdOfPresenter = 0;
    private parentAccountId = 0;
    private accountId = 0;
    private id = 0;
    private modalRefCT: NzModalRef | null = null;
    private modalRefCTS: Subscription | null = null;
    private certificationTypeFormS: Subscription | null | undefined = null;

    constructor(
        private fb: FormBuilder,
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: TrainingService,
        private accountService: AccountService,
        private rosterService: RosterService,
        private certificationTypeService: CertificationTypeService,
        private stringMatcherService: StringMatcherService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {
        this.parentAccountId = NumberHelper.toNumber(this.activatedRoute.parent?.parent?.snapshot.params['clientId']) || 0;
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.id = NumberHelper.toNumber(this.activatedRoute.snapshot.params['trainingId']) || 0;
        this.isForClient = this.accountId === 0;
        this.accountIdOfPresenter = this.isForClient ? this.parentAccountId : this.accountId;

        this.trainingForm = this.fb.group({
            id: [null],
            accountId: [this.accountIdOfPresenter],
            presentedBy: [[]],
            completedDate: [null],
            startTime: [null],
            endTime: [null],
            duration: [0],
            nameOfTraining: [''],
            certificationTypeId: [null],
            attachments: [[]],
            description: [''],
            comments: [''],
            participants: [[]],
        });
    }

    ngOnInit(): void {
        this.tableSearchP = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        const tableSearchLA = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
        if (this.isForClient) {
            tableSearchLA.search.parentAccountId = this.parentAccountId;
        } else {
            tableSearchLA.search.accountIds = [this.accountId];
        }

        forkJoin([
            this.certificationTypeService.getAllAtOnce(),
            this.accountService.get(this.accountIdOfPresenter),
            this.accountService.getAllAtOnce(tableSearchLA),
            Assert.isPositiveNumber(this.id) ? this.service.get(this.id) : of(null),
        ]).subscribe({
            next: ([certificationTypes, account, tdLinkingAccounts, training]) => {
                this.certificationTypes = certificationTypes.data;
                this.account = account;
                this.linkingAccounts = tdLinkingAccounts.data;
                if (training) {
                    this.trainingForm.patchValue(training);
                    this.calculateDuration();
                }
            },
        });
        this.searchPChange$
            .asObservable()
            .pipe(
                debounceTime(500),
                filter((value: { keyword: string; similar: boolean }) => Assert.isNotEmptyString(value.keyword)),
                switchMap(({ keyword, similar }) => {
                    this.tableSearchP.search.value = keyword;
                    if (this.isForClient) {
                        this.tableSearchP.search.parentAccountId = this.parentAccountId;
                    } else {
                        this.tableSearchP.search.accountId = this.accountId;
                    }
                    return similar === true
                        ? this.rosterService.getSimilarOnces(this.tableSearchP)
                        : this.rosterService.getAllAtOnce(this.tableSearchP);
                })
            )
            .subscribe((tableData: NzTableData<AccountUser>) => (this.tableDataP = tableData));

        // Add listeners for start and end time changes to calculate duration
        this.trainingForm.get('startTime')?.valueChanges.subscribe(() => {
            this.calculateDuration();
        });

        this.trainingForm.get('endTime')?.valueChanges.subscribe(() => {
            this.calculateDuration();
        });
    }

    calculateDuration(): void {
        const startTime = this.trainingForm.get('startTime')?.value;
        const endTime = this.trainingForm.get('endTime')?.value;

        if (startTime && endTime) {
            this.calculatedDuration = differenceInMinutes(endTime, startTime);
            if (this.calculatedDuration < 0) {
                // Handle case where end time is on the next day
                this.calculatedDuration += 24 * 60; // Add 24 hours in minutes
            }
            this.trainingForm.get('duration')?.setValue(this.calculatedDuration);
        } else {
            this.calculatedDuration = 0;
            this.trainingForm.get('duration')?.setValue(0);
        }
    }

    ngOnDestroy(): void {
        this.searchPChange$.unsubscribe();
        if (this.modalRefCTS) {
            this.modalRefCTS.unsubscribe();
        }
        if (this.certificationTypeFormS) {
            this.certificationTypeFormS.unsubscribe();
        }
    }

    onSearch({ keyword, similar }: { keyword: string; similar: boolean }): void {
        this.searchPChange$.next({ keyword, similar });
    }

    onImport(): void {
        const modalRef = this.modalService.create<
            ParticipantsImportComponent,
            { accountId: number },
            TrainingParticipant[] | null | undefined
        >({
            nzTitle: 'Import Participants',
            nzContent: ParticipantsImportComponent,
            nzFooter: null,
            nzWidth: '900px',
            nzData: {
                accountId: this.accountIdOfPresenter,
            },
        });
        modalRef.afterClose.subscribe((participants: TrainingParticipant[] | null | undefined) => {
            if (participants) {
                const updatedParticipants = this.trainingForm.controls['participants'].value;
                updatedParticipants.push(...participants);
                this.trainingForm.controls['participants'].patchValue(updatedParticipants);
            }
        });
    }

    onCertificationTypeChanged(certificationTypeId: number): void {
        if (certificationTypeId == -1) {
            this.certificationType = new CertificationType();
            this.similarCertificationTypes = [];
            if (this.modalRefCTS) {
                this.modalRefCTS.unsubscribe();
            }
            this.modalRefCT = this.modalService.create({
                nzTitle: 'Certification Type',
                nzContent: this.tplCertificationTypeForm,
                nzOkText: 'Add',
                nzOkDisabled: true,
                nzOnOk: () => {
                    // Check if the typed name matches an existing certification type
                    const existingCertificationType = this.certificationTypes.find(
                        ct => ct.name.trim().toLowerCase() === this.certificationType.name.trim().toLowerCase()
                    );

                    if (existingCertificationType) {
                        // Use the existing certification type instead of creating a new one
                        this.trainingForm.controls['certificationTypeId'].patchValue(existingCertificationType.id);
                        return true;
                    }

                    // Create a new certification type if no match is found
                    return this.certificationTypeService
                        .create(this.certificationType)
                        .subscribe((savedCertificationType: CertificationType) => {
                            this.certificationTypes.push(savedCertificationType);
                            this.certificationTypes.sort((a, b) => a.name.localeCompare(b.name));
                            this.trainingForm.controls['certificationTypeId'].patchValue(savedCertificationType.id);
                            return true;
                        });
                },
            });
            this.modalRefCTS = this.modalRefCT.afterOpen.subscribe(() => {
                if (this.certificationTypeFormS) {
                    this.certificationTypeFormS.unsubscribe();
                }
                this.certificationTypeFormS = this.certificationTypeForm.valueChanges?.subscribe(() => {
                    if (this.modalRefCT) {
                        this.modalRefCT?.updateConfig({
                            nzOkDisabled: this.certificationTypeForm.valid !== true,
                        });
                    }
                });
            });
        }
    }

    onCertificationTypeNameChange(name: string): void {
        this.similarCertificationTypes = this.stringMatcherService.findSimilar(name, this.certificationTypes, ct => ct.name);
    }

    selectExistingCertificationType(ct: CertificationType): void {
        this.trainingForm.controls['certificationTypeId'].patchValue(ct.id);
        this.modalRefCT?.close();
    }

    deleteAttachment = (attachmentPath: string): void => {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the attachment?',
            nzOnOk: () => {
                this.service.deleteAttachmentFile({ path: attachmentPath }).subscribe(() => {
                    const attachments = this.trainingForm.controls['attachments'].value || [];
                    const index = attachments.indexOf(attachmentPath);
                    if (index > -1) {
                        attachments.splice(index, 1);
                    }
                    this.trainingForm.controls['attachments'].patchValue(attachments);
                });
            },
        });
    };

    onDownloadFile = (attachmentPath: string): void => {
        this.service.getAttachmentFile({ path: attachmentPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(attachmentPath) || 'attachment');
        });
    };

    save(): void {
        CommonFunctions.markFormGroupAsDirty(this.trainingForm);
        if (!this.trainingForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }

        const trainingRecord = this.trainingForm.value;
        trainingRecord.completedDate = Assert.isDate(trainingRecord.completedDate)
            ? formatISO(trainingRecord.completedDate, { representation: 'date' }) + 'T00:00:00Z'
            : null;
        trainingRecord.startTime = Assert.isDate(trainingRecord.startTime) ? format(trainingRecord.startTime, 'HH:mm:00') : null;
        trainingRecord.endTime = Assert.isDate(trainingRecord.endTime) ? format(trainingRecord.endTime, 'HH:mm:00') : null;
        trainingRecord.certificationType = trainingRecord.certificationTypeId
            ? this.certificationTypes.find(x => x.id === trainingRecord.certificationTypeId)
            : null;

        const observable = Assert.isPositiveNumber(this.id)
            ? this.service.update(this.id, trainingRecord)
            : this.service.create(trainingRecord);

        observable.subscribe({
            next: (updatedTraining: Training) => {
                this.training = updatedTraining;

                // If training has log data, show it in a modal
                if (this.training.trainingLogs || this.training.participantLogs) {
                    return this.modalService.create({
                        nzTitle: 'Training Log Details',
                        nzContent: this.tplLogsModal,
                        nzWidth: '80%',
                        nzCancelDisabled: true,
                        nzOnOk: () => {
                            this.cancel();
                            return true;
                        },
                    });
                } else {
                    this.cancel();
                    return true;
                }
            },
            error: error => CommonFunctions.setFormError(error, this.trainingForm),
        });
    }

    cancel(): void {
        if (Assert.isPositiveNumber(this.id)) {
            this.router.navigate(['../../', 'list'], { relativeTo: this.activatedRoute });
        } else {
            this.router.navigate(['../', 'list'], { relativeTo: this.activatedRoute });
        }
    }

    getAllParticipantLogs(): any[] {
        if (!this.training || !this.training.participantLogs || this.training.participantLogs.size === 0) {
            return [];
        }

        const allLogs: any[] = [];

        this.training.participantLogs.forEach((logContext, participantId) => {
            if (logContext.logs && logContext.logs.length) {
                logContext.logs.forEach(log => {
                    allLogs.push({
                        ...log,
                        participantId,
                    });
                });
            }
        });

        return allLogs;
    }
}
