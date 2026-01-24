import { Component, OnInit, inject } from '@angular/core';
import { FormGroup, FormBuilder } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { SafetyStarService } from './safety-star.service';
import { SafetyStar, SafetyStarModalData } from '../models/safety-star';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { Assert } from '../utilities/assert';
import { formatISO } from 'date-fns';
import { AccountUserSearch, AccountUser } from '../models/account-user';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { RosterService } from '../roster/roster.service';

@Component({
    templateUrl: './safety-star-form.component.html',
})
export class SafetyStarFormComponent implements OnInit {
    safetyStarForm!: FormGroup;
    tableSearchAU: NzTableSearch<AccountUserSearch> = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name', 'ASC');
    accountUsers: AccountUser[] = [];

    readonly nzModalData: SafetyStarModalData = inject(NZ_MODAL_DATA);

    constructor(
        private fb: FormBuilder,
        private service: SafetyStarService,
        private rosterService: RosterService,
        private message: NzNotificationService,
        private modalRef: NzModalRef
    ) {
        this.safetyStarForm = this.fb.group({
            id: [null],
            accountId: [this.nzModalData.accountId],
            title: [''],
            awardedToId: [null],
            awardedBy: [''],
            dateAwarded: [null],
            comments: [''],
        });
    }

    ngOnInit(): void {
        this.tableSearchAU.search.accountId = this.nzModalData.accountId;
        this.rosterService.getAllAtOnce(this.tableSearchAU).subscribe((tableData: NzTableData<AccountUser>) => {
            this.accountUsers = tableData.data;

            if (this.nzModalData.safetyStar) {
                this.safetyStarForm.patchValue(this.nzModalData.safetyStar);
            }

            // If awardedToId is provided in modal data, set it
            if (this.nzModalData.awardedToId) {
                this.safetyStarForm.patchValue({ awardedToId: this.nzModalData.awardedToId });
            }

            // If lockAwardedToId is true, disable the awardedToId field
            if (this.nzModalData.lockAwardedToId) {
                this.safetyStarForm.get('awardedToId')?.disable();
            }
        });
    }

    onDownloadFile(safetyStar: SafetyStar): void {
        this.service.downloadFile(safetyStar.id).subscribe({
            next: (blob: Blob) => {
                SaveAsHelper.pdf(blob, 'SafetyStarAward.pdf');
            },
            error: error => {
                console.error('Error downloading safety star:', error);
            },
        });
    }

    save(): void {
        CommonFunctions.markFormGroupAsDirty(this.safetyStarForm);
        if (!this.safetyStarForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }

        // getRawValue() includes disabled fields, unlike value which excludes them
        const safetyStar = this.safetyStarForm.getRawValue();
        safetyStar.dateAwarded = Assert.isDate(safetyStar.dateAwarded)
            ? formatISO(safetyStar.dateAwarded, { representation: 'date' }) + 'T00:00:00Z'
            : null;

        // Add awardedTo object
        if (safetyStar.awardedToId) {
            const selectedUser = this.accountUsers.find(au => au.userId === safetyStar.awardedToId);
            if (selectedUser) {
                safetyStar.awardedTo = selectedUser.user;
            }
        }

        const observable = this.nzModalData.safetyStar
            ? this.service.update(this.nzModalData.safetyStar.id, safetyStar)
            : this.service.create(safetyStar);

        observable.subscribe({
            next: (safetyStar: SafetyStar) => {
                this.message.success(Messages.safetyStarSaveSuccess, '', {
                    nzKey: 'key',
                });

                this.modalRef.close(safetyStar);
            },
            error: error => CommonFunctions.setFormError(error, this.safetyStarForm),
        });
    }

    cancel(): void {
        this.modalRef.close(null);
    }
}
