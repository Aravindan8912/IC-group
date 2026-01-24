import { Component, EventEmitter, Input, Output } from '@angular/core';
import { SertUserType } from '../models/types/sert.type';
import { RosterInfoComponent } from '../roster/roster-info.component';
import { NzModalService } from 'ng-zorro-antd/modal';

@Component({
    selector: 'app-sert-team-user',
    templateUrl: './sert-team-user.component.html',
})
export class SertTeamUserComponent {
    @Input() sertUser!: SertUserType;
    @Input() accountId!: number;
    @Input() roleName!: string;
    @Input() userName!: string;
    @Output() removeUser = new EventEmitter<SertUserType>();
    @Output() toggleUserActive = new EventEmitter<SertUserType>();

    constructor(private modal: NzModalService) {}

    removeUserClick(sertUser: SertUserType): void {
        this.removeUser.emit(sertUser);
    }

    openUserDetails(sertUser: SertUserType): void {
        this.modal.create({
            nzTitle: 'Sert User Info',
            nzContent: RosterInfoComponent,
            nzData: {
                accountId: this.accountId,
                userId: sertUser.userId,
            },
            nzWidth: '650px',
            nzClosable: true,
            nzOkText: null,
            nzCancelText: 'Close',
        });
    }

    toggleActive(sertUser: SertUserType): void {
        sertUser.active = !sertUser.active;
        this.toggleUserActive.emit(sertUser);
    }
}
