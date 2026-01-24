import { Component, OnInit, inject } from '@angular/core';
import { FormGroup, FormBuilder, Validators } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NZ_MODAL_DATA, NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { Law } from '../models/law';
import { LawService } from '../shared/services/law.service';
import { StateService } from '../shared/services/state.service';
import { State } from '../models/state';
import { LawModalData } from '../models/types/calendar.type';
import { SharedUrls } from '../utilities/urls';
import { Store } from '@ngxs/store';

@Component({
    templateUrl: './law-form.component.html',
})
export class LawFormComponent implements OnInit {
    lawForm!: FormGroup;
    states: State[] = [];
    fileUploadUrl = SharedUrls.uploadLawFile;
    readonly nzModalData: LawModalData = inject(NZ_MODAL_DATA);

    constructor(
        private fb: FormBuilder,
        private service: LawService,
        private stateService: StateService,
        private store: Store,
        private message: NzNotificationService,
        private modalService: NzModalService,
        private modalRef: NzModalRef
    ) {
        this.lawForm = this.fb.group({
            id: [null],
            stateAbbr: [null, Validators.required],
            title: ['', [Validators.required]],
            description: [''],
            isFile: [true],
            file: [null],
            link: [null, [Validators.pattern('https?://.+')]],
        });

        this.lawForm.get('isFile')?.valueChanges.subscribe(isFile => {
            if (isFile) {
                this.lawForm.get('link')?.setValue(null);
            } else {
                this.lawForm.get('file')?.setValue(null);
            }
        });
    }

    ngOnInit(): void {
        this.stateService.getAll().subscribe((states: State[]) => {
            this.states = states;
            if (this.nzModalData.law) {
                this.lawForm.patchValue(this.nzModalData.law);
            }
        });
    }

    save(): void {
        CommonFunctions.markFormGroupAsDirty(this.lawForm);
        if (!this.lawForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        this.service.save(this.lawForm.value).subscribe({
            next: (law: Law) => {
                this.message.success(Messages.lawSaveSuccess, '', {
                    nzKey: 'key',
                });

                this.modalRef.close(law);
            },
            error: error => CommonFunctions.setFormError(error, this.lawForm),
        });
    }

    cancel(): void {
        this.modalRef.close(null);
    }

    deleteLawFile = (filePath: string): void => {
        if (!this.nzModalData.law) {
            return;
        }
        const lawId = this.nzModalData.law.id;
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the file?',
            nzOnOk: () => {
                this.service.deleteLawFile(lawId, { path: filePath }).subscribe(() => {
                    this.lawForm.controls['file'].patchValue(null);
                    this.message.success(Messages.lawFileDeleteSuccess, '', { nzKey: 'key' });
                });
            },
        });
    };
}
