import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { mergeMap } from 'rxjs';
import { RosterService } from './roster.service';
import { AccountUser } from '../models/account-user';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { Certification } from '../models/types/certification.type';
import { IFilePathDto } from '../models/file';
import { CertificationTypeService } from '../shared/services/certificaiton-type.service';
import { NzTableData } from '../utilities/nz-table.adapter';
import { CertificationType } from '../models/certification-type';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Messages } from '../utilities/message';

@Component({
    templateUrl: './roster-view.component.html',
})
export class RosterViewComponent implements OnInit {
    parentAccountId: number;
    accountId: number;
    userId: number | null = null;
    accountUser: AccountUser | null = null;
    certificationTypes: CertificationType[] = [];

    get isSchoolView(): boolean {
        return (
            this.authService.getAccountTypeId() === AccountTypeId.District || this.authService.getAccountTypeId() === AccountTypeId.School
        );
    }

    get isInactive(): boolean {
        return this.accountUser?.deletedDate !== null && this.accountUser?.deletedDate !== undefined;
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private authService: AuthService,
        private service: RosterService,
        private certificationTypeService: CertificationTypeService,
        private message: NzNotificationService
    ) {
        this.parentAccountId = NumberHelper.toNumber(this.activatedRoute.parent?.parent?.parent?.parent?.snapshot.params['clientId']) || 0;
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
    }

    ngOnInit() {
        this.activatedRoute.paramMap
            .pipe(
                mergeMap((paramMap: ParamMap) => {
                    this.userId = NumberHelper.toNumber(paramMap.get('userId'));
                    return this.certificationTypeService.getAllAtOnce();
                }),
                mergeMap((certificationTypesTD: NzTableData<CertificationType>) => {
                    this.certificationTypes = certificationTypesTD.data;
                    return this.service.getById(this.accountId, this.userId || 0, true);
                })
            )
            .subscribe((accountUser: AccountUser) => {
                this.accountUser = accountUser;
            });
    }

    getCertificationName(certificationTypeId: number): string {
        return this.certificationTypes.find(ct => ct.id === certificationTypeId)?.name || 'Not Assigned';
    }

    hasFile(c: Certification): boolean {
        return c.filePath !== '' && c.filePath !== undefined;
    }

    onDownloadCertification(c: Certification): void {
        this.service.getCertificationFile({ path: c.filePath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, c.originalFileName);
        });
    }

    getTrainingLink(trainingId: number): string {
        return this.isSchoolView
            ? `../../../record-of-training/view/${trainingId}`
            : `/ic-group/clients/${this.parentAccountId}/record-of-training/view/${trainingId}`;
    }

    onActivateClicked(): void {
        this.service.restoreById(this.accountId, this.userId || 0).subscribe({
            next: () => {
                this.message.success(Messages.rosterActivateSuccess, '', {
                    nzKey: 'key',
                });
                this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
            },
        });
    }
}
