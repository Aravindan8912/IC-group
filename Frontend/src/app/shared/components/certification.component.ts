import { Component, EventEmitter, Input, OnDestroy, OnInit, Output, TemplateRef, ViewChild } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR, NgForm } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Certification } from 'src/app/models/types/certification.type';
import { CertificationTypeService } from '../services/certificaiton-type.service';
import { NzTableData } from 'src/app/utilities/nz-table.adapter';
import { CertificationType } from 'src/app/models/certification-type';
import * as urls from '../../utilities/urls';
import { NzUploadChangeParam } from 'ng-zorro-antd/upload';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { UploadStatusType } from 'src/app/models/types/upload.type';
import { DateTimeHelper } from 'src/app/utilities/date-time.helper';
import { Subscription } from 'rxjs';
@Component({
    selector: 'app-certification',
    templateUrl: './certification.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: CertificationComponent,
            multi: true,
        },
    ],
})
export class CertificationComponent implements ControlValueAccessor, OnInit, OnDestroy {
    @ViewChild('tplCertificateForm') tplCertificateForm!: TemplateRef<object>;
    @ViewChild('certificateForm', { static: false }) certificateForm!: NgForm;
    @ViewChild('tplCertificationTypeForm') tplCertificationTypeForm!: TemplateRef<object>;
    @ViewChild('certificationTypeForm', { static: false }) certificationTypeForm!: NgForm;

    @Input() accountId = 0;
    @Input() fieldName!: string;
    @Input() limit = 1;
    @Input() accept = '.pdf, .jpg, .jpeg, .png';
    @Output() downloadCertification = new EventEmitter<Certification>();
    @Output() deleteCertification = new EventEmitter<Certification>();

    certificationTypes: CertificationType[] = [];
    certificationType = new CertificationType();
    certification: Certification = this.createCertificate();
    certifications: Certification[] = [];
    uploadUrl = urls.RosterUrls.uploadCertification;
    private uploadStatus: UploadStatusType = 'not-started';
    private modalRef: NzModalRef | null = null;
    private modalRefCT: NzModalRef | null = null;
    private modalRefCTS: Subscription | null = null;
    private certificationTypeFormS: Subscription | null | undefined = null;

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: Certification[]) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    get hasLimitExcceded(): boolean {
        return this.limit !== 0 && this.limit <= this.certifications.length;
    }

    constructor(
        private certificationTypeService: CertificationTypeService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {}

    ngOnInit(): void {
        this.certificationTypeService.getAllAtOnce().subscribe((certificationTypesTD: NzTableData<CertificationType>) => {
            this.certificationTypes = certificationTypesTD.data.sort((a, b) => a.name.localeCompare(b.name));
        });
    }

    ngOnDestroy(): void {
        if (this.modalRefCTS) {
            this.modalRefCTS.unsubscribe();
        }
        if (this.certificationTypeFormS) {
            this.certificationTypeFormS.unsubscribe();
        }
    }

    writeValue(value: Certification[]) {
        this.certifications = value;
    }

    registerOnChange(fn: (value: Certification[]) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    onCertificationTypeChanged(certificationTypeId: number): void {
        if (certificationTypeId == -1) {
            this.certificationType = new CertificationType();
            if (this.modalRefCTS) {
                this.modalRefCTS.unsubscribe();
            }
            this.modalRefCT = this.modalService.create({
                nzTitle: 'Certification Type',
                nzContent: this.tplCertificationTypeForm,
                nzOkText: 'Add',
                nzOkDisabled: true,
                nzOnOk: () => {
                    return this.certificationTypeService
                        .create(this.certificationType)
                        .subscribe((savedCertificationType: CertificationType) => {
                            this.certificationTypes.push(savedCertificationType);
                            this.certificationTypes.sort((a, b) => a.name.localeCompare(b.name));
                            this.certification.certificateTypeId = savedCertificationType.id;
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

    uploadCertificate(): void {
        this.uploadStatus = 'not-started';
        this.certification = this.createCertificate();
        this.modalRef = this.modalService.create({
            nzTitle: 'Add Training details',
            nzContent: this.tplCertificateForm,
            nzOkText: 'Add',
            nzCancelDisabled: !(this.uploadStatus === 'not-started' || this.uploadStatus === 'done'),
            nzOnOk: () => {
                this.certification.dateCompleted = DateTimeHelper.formatDate(this.certification.dateCompleted, 'P');
                this.certification.expiresOn = DateTimeHelper.formatDate(this.certification.expiresOn, 'P');
                this.certifications.push(this.certification);
                this.onChange(this.certifications);
                return true;
            },
        });
    }

    handleUploadChange(info: NzUploadChangeParam): void {
        if (info.file.status !== 'uploading') {
            this.uploadStatus = 'in-progress';
        }
        if (info.file.status === 'done') {
            this.uploadStatus = 'completed';
            this.certification.filePath = info.file.response.key;
            this.certification.originalFileName = info.file.response.originalname;
            this.message.success(`${info.file.name} file uploaded successfully`, '');
        } else if (info.file.status === 'error') {
            this.uploadStatus = 'not-started';
            this.message.error(`${info.file.name} file upload failed`, '');
        }
        if (this.modalRef) {
            this.modalRef?.updateConfig({
                nzOkDisabled:
                    this.certificateForm !== null &&
                    this.certificateForm.valid === true &&
                    (this.uploadStatus === 'not-started' || this.uploadStatus === 'in-progress'),
                nzCancelDisabled: !(this.uploadStatus === 'not-started' || this.uploadStatus === 'completed'),
            });
        }
    }

    getCertificationName(certificationTypeId: number): string {
        return this.certificationTypes.find(ct => ct.id === certificationTypeId)?.name || 'Not Assigned';
    }

    hasFile(c: Certification): boolean {
        return c.filePath !== '' && c.filePath !== undefined;
    }

    download(c: Certification): void {
        this.downloadCertification.emit(c);
    }

    deleteFile(c: Certification): void {
        this.deleteCertification.emit(c);
    }

    private createCertificate(): Certification {
        return {
            certificateName: '',
            certificateTypeId: 0,
            filePath: '',
            originalFileName: '',
            dateCompleted: '',
            expiresOn: '',
            checksum: '',
            accountId: this.accountId,
            trainingId: 0,
        };
    }
}
