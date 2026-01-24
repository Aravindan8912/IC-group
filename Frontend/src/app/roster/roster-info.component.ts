import { Component, OnInit } from '@angular/core';
import { RosterService } from './roster.service';
import { AccountUser } from '../models/account-user';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    templateUrl: './roster-info.component.html',
})
export class RosterInfoComponent implements OnInit {
    accountId: number;
    userId: number;
    accountUser: AccountUser | null = null;

    get isSchoolView(): boolean {
        return (
            this.authService.getAccountTypeId() === AccountTypeId.District || this.authService.getAccountTypeId() === AccountTypeId.School
        );
    }

    constructor(
        private authService: AuthService,
        private service: RosterService,
        private modalRef: NzModalRef
    ) {
        const data: { accountId: number; userId: number } = this.modalRef.getConfig().nzData;
        this.accountId = data.accountId;
        this.userId = data.userId;
    }

    ngOnInit() {
        this.service.getById(this.accountId, this.userId).subscribe((accountUser: AccountUser) => {
            this.accountUser = accountUser;
        });
    }
}
