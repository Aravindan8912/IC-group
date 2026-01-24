import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { SertRole, SertRoleSearch } from '../models/sert-role';
import { NumberHelper } from '../utilities/number.helper';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { SertRoleService } from './sert-role.service';
import { SertGroupNames, SertGroup, SertTeam } from '../models/types/sert.type';
import { convertSertDataToSertGroups } from './sert.helper';
import { SertService } from './sert.service';
import { Observable, forkJoin } from 'rxjs';
import { Sert } from '../models/sert';
import { Messages } from '../utilities/message';
import { RosterService } from '../roster/roster.service';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { Select } from '@ngxs/store';
import { AccountState, AccountStateModel } from '../account/account.state';
import { DisplayTerms, defaultDisplayTerms } from '../models/types/display-terms.type';
import { NzModalService } from 'ng-zorro-antd/modal';

@Component({
    templateUrl: './sert-master-list.component.html',
})
export class SertMasterListComponent implements OnInit {
    accountId: number;
    sertRoles: SertRole[] = [];
    sertGroupTree: SertGroup[] = [];
    sert: Sert | null = null;
    assignedUsers: AccountUser[] = [];
    roleIdsByGroup: { [key: string]: number[] } = {};

    @Select(AccountState) accountStateModel$!: Observable<AccountStateModel>;
    displayTerms: DisplayTerms = defaultDisplayTerms;

    constructor(
        private activatedRoute: ActivatedRoute,
        private serviceSR: SertRoleService,
        private service: SertService,
        private serviceR: RosterService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
    }

    ngOnInit(): void {
        this.accountStateModel$.subscribe((state: AccountStateModel) => {
            this.displayTerms = state.displayTerms;
        });
        const tableSearchSR = new NzTableSearch<SertRoleSearch>(new SertRoleSearch(), 'id');
        tableSearchSR.search.accountId = this.accountId;
        forkJoin([this.serviceSR.getAllAtOnce(tableSearchSR), this.service.get(this.accountId)]).subscribe({
            next: ([tdSertRoles, sert]) => {
                this.sertRoles = tdSertRoles.data;
                this.roleIdsByGroup = this.sertRoles.reduce((acc: { [key: string]: number[] }, role) => {
                    if (!acc[role.groupName]) {
                        acc[role.groupName] = [];
                    }
                    acc[role.groupName].push(role.id);
                    return acc;
                }, {});
                this.loadSert(sert);
            },
        });
    }

    save(): void {
        if (!this.sert) {
            return;
        }
        this.sertGroupTree.forEach(gr => {
            const sertGroup = this.sert?.sertData.groups.find(g => g.name === gr.groupName);
            if (sertGroup) {
                sertGroup.teams = gr.teams.map(team => ({
                    teamId: team.teamId,
                    teamName: team.teamName,
                    roleId: team.roleId,
                    users: team.users,
                }));
            }
        });
        const sertO = this.sert.id ? this.service.update(this.sert?.accountId, this.sert) : this.service.create(this.sert);
        sertO.subscribe({
            next: (updatedSert: Sert) => {
                this.sert = updatedSert;
                this.message.success(Messages.sertTeamSaveSuccess(this.displayTerms.SERT.shortForm), '', {
                    nzKey: 'key',
                });
            },
            error: error => {
                if (error.statusCode === 409) {
                    this.modalService.error({
                        nzTitle: 'Error',
                        nzContent: error.message,
                    });
                }
            },
        });
    }

    getAssignedUsers(sertTeam: SertTeam): AccountUser[] {
        const userIds = sertTeam.users.filter(u => u.userId !== null).map(u => u.userId);
        return this.assignedUsers.filter(au => userIds.includes(au.userId)) || ([] as AccountUser[]);
    }

    getRoleIds(group: SertGroup): number[] {
        return this.roleIdsByGroup[group.groupName] || [];
    }

    getTeamsByRole(groupName: SertGroupNames, roleId: number): SertTeam[] {
        return this.sertGroupTree.find(gr => gr.groupName === groupName)?.teams.filter(t => t.roleId === roleId) || [];
    }

    canAddTeamForRole(groupName: SertGroupNames, roleId: number): boolean {
        const sr = this.sertRoles.find(sr => sr.id === roleId);
        if (!sr || !sr.expandable) {
            return false;
        }
        return true;
    }

    getRoleName(roleId: number): string {
        return this.sertRoles.find(sr => sr.id === roleId)?.name || '';
    }

    addTeamForRole(groupName: SertGroupNames, roleId: number) {
        const gr = this.sertGroupTree.find(gr => gr.groupName === groupName);
        const sr = this.sertRoles.find(sr => sr.id === roleId);
        if (!gr || !sr) {
            return;
        }
        const teamId = Math.max(...gr.teams.map(team => team.teamId)) + 1;
        const existingTeams = gr.teams.filter(sr => sr.roleId === roleId).length;
        gr.teams.push({
            teamId: teamId,
            teamName: `${sr.name} ${existingTeams + 1}`,
            roleId: sr.id,
            role: sr,
            users: Array.from({ length: sr.teamStructure.members }).map((v, i) => ({
                roleId: sr.id,
                userId: null,
                order: i + 1,
                active: true,
            })),
        });
        gr.teams.sort((a, b) => {
            if (a.roleId !== b.roleId) {
                return a.roleId - b.roleId;
            }
            return a.teamId - b.teamId;
        });
    }

    removeTeam(groupName: SertGroupNames, teamId: number) {
        const gr = this.sertGroupTree.find(gr => gr.groupName === groupName);
        if (!gr) {
            return;
        }
        const teamIndex = gr.teams.findIndex(team => team.teamId === teamId);
        if (teamIndex >= 0) {
            gr.teams.splice(teamIndex, 1);
        }
    }

    autoGenerateTeam(): void {
        this.service.autoGenerateTeam(this.accountId).subscribe((sert: Sert) => {
            this.message.success(Messages.sertAutoGenerateTeamSuccess(this.displayTerms.SERT.shortForm), '', {
                nzKey: 'key',
            });
            this.loadSert(sert);
        });
    }

    private loadSert(sert: Sert) {
        this.sert = sert;
        const alreadyAssignedIds: number[] = [];
        this.sert.sertData.independentUsers.forEach(su => {
            if (su.userId) {
                alreadyAssignedIds.push(su.userId);
            }
        });
        this.sert.sertData.groups.forEach(gr => {
            gr.teams.forEach(t =>
                t.users.forEach(su => {
                    if (su.userId) {
                        alreadyAssignedIds.push(su.userId);
                    }
                })
            );
        });
        const tableSearchR = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        tableSearchR.search.accountId = this.accountId;
        tableSearchR.search.userIds = alreadyAssignedIds;
        this.serviceR.getAllAtOnce(tableSearchR).subscribe((tdRoster: NzTableData<AccountUser>) => {
            this.assignedUsers = tdRoster.data;
            if (this.sert?.sertData) {
                this.sertGroupTree = convertSertDataToSertGroups(this.sert?.sertData, this.sertRoles);
            }
        });
    }
}
