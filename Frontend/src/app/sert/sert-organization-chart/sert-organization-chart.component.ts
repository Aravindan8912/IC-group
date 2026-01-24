import { Component, Input, OnInit, Inject, Optional, Output, EventEmitter, ChangeDetectorRef } from '@angular/core';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { SertOrganizationChart } from '../../models/sert-organization-chart';
import { SertRole, SertRoleSearch } from '../../models/sert-role';
import { User } from '../../models/user';
import {
    SertGroupType,
    SertTeamType,
    SertUpdateTeam,
    SertUpdateTeamUser,
    SertUserType,
    SyncSertUpdateType,
    getGroupNameFromRoleId,
} from '../../models/types/sert.type';
import { SertRoleService } from '../sert-role.service';
import { RosterService } from '../../roster/roster.service';
import { AccountUser, AccountUserSearch } from '../../models/account-user';
import { NzTableData, NzTableSearch } from '../../utilities/nz-table.adapter';
import { mergeMap } from 'rxjs';
import { parseTeamRoleId } from '../sert.helper';
import { SertPositionValidationService } from '../sert-position-validation.service';
import { NzModalService, NZ_MODAL_DATA } from 'ng-zorro-antd/modal';

@Component({
    selector: 'app-sert-organization-chart',
    templateUrl: './sert-organization-chart.component.html',
})
export class SertOrganizationChartComponent implements OnInit {
    @Input() fullWidthScreen = true;
    @Input() sert: SertOrganizationChart | null = null;
    @Input() accountId!: number;
    @Input() showActiveOnly = false;
    @Output() teamAdded = new EventEmitter<SertUpdateTeam>();
    @Output() teamRemoved = new EventEmitter<SertUpdateTeam>();
    @Output() teamUserRemoved = new EventEmitter<SertUpdateTeamUser>();
    @Output() teamUserUpdated = new EventEmitter<SertUpdateTeamUser>();

    sertRoles: SertRole[] = [];
    roster: User[] = [];
    rosterSearchValue = '';

    get rosterAvailableIds(): number[] {
        return this.filteredRoster.map(u => u.id);
    }

    get filteredRoster(): User[] {
        if (!this.rosterSearchValue.trim()) {
            return this.roster;
        }
        const searchTerm = this.rosterSearchValue.toLowerCase();
        return this.roster.filter(
            user => user.name.toLowerCase().startsWith(searchTerm) || `${user.name}`.toLowerCase().startsWith(searchTerm)
        );
    }

    constructor(
        private sertRoleService: SertRoleService,
        private rosterService: RosterService,
        private positionValidationService: SertPositionValidationService,
        private modalService: NzModalService,
        private cdr: ChangeDetectorRef,
        @Optional() @Inject(NZ_MODAL_DATA) private modalData: { accountId: number; sert: SertOrganizationChart } | null = null
    ) {}

    ngOnInit(): void {
        // Check if we have modal data (when used in modal) or use inputs (when used directly)
        if (this.modalData) {
            this.sert = this.modalData.sert;
            this.accountId = this.modalData.accountId;
        }
        this.loadData();
    }

    loadData(): void {
        const tableSearchSR = new NzTableSearch<SertRoleSearch>(new SertRoleSearch(), 'name');
        tableSearchSR.search.accountId = this.accountId;
        const tableSearchR = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        tableSearchR.search.accountId = this.accountId;

        this.sertRoleService
            .getAllAtOnce(tableSearchSR)
            .pipe(
                mergeMap((tableDataSR: NzTableData<SertRole>) => {
                    this.sertRoles = tableDataSR.data;
                    return this.rosterService.getAllAtOnce(tableSearchR);
                })
            )
            .subscribe((tableDataR: NzTableData<AccountUser>) => {
                this.roster = tableDataR.data.map(au => au.user);
            });
        this.sert?.sertData.groups.forEach(gr => {
            gr.teams.sort((a, b) => {
                if (a.roleId !== b.roleId) {
                    return a.roleId - b.roleId;
                }
                return a.teamId - b.teamId;
            });
        });
    }

    getDisplayName(userId: number | null): string {
        return (userId && this.roster.find(u => u.id === userId)?.name) || `Staff not found (${userId?.toString()})`;
    }

    get uniqueIds(): string[] {
        return [
            ...(this.sert?.sertData.independentUsers.map(userRole => `team-0-role-${userRole.roleId}`) || []),
            ...(this.sert?.sertData.groups.flatMap(group => group.teams.map(team => `team-${team.teamId}-role-${team.roleId}`)) || []),
        ];
    }

    getSertRoleName(sertUser: SertUserType): string {
        return this.sertRoles.find(sr => sr.id === sertUser.roleId)?.name || '';
    }

    getSertRole(sertUser: SertUserType): SertRole | null {
        return this.sertRoles.find(sr => sr.id === sertUser.roleId) || null;
    }

    findByUniqueId(uniqueId: string): SertUserType | null {
        const teamRoleId = parseTeamRoleId(uniqueId);
        for (const userRole of this.sert?.sertData.independentUsers || []) {
            if (userRole.roleId === teamRoleId.roleId) {
                return userRole;
            }
        }
        for (const group of this.sert?.sertData.groups || []) {
            for (const team of group.teams) {
                if (team.teamId === teamRoleId.teamId && team.roleId === teamRoleId.roleId) {
                    for (const user of team.users) {
                        if (user.roleId === teamRoleId.roleId) {
                            return user;
                        }
                    }
                }
            }
        }
        return null;
    }

    findUserInSert(userId: number): SertUserType | null {
        if (!this.sert) {
            return null;
        }
        const independentUser = this.sert.sertData.independentUsers.find(user => user.userId === userId);
        if (independentUser) {
            return independentUser;
        }
        for (const group of this.sert.sertData.groups) {
            for (const team of group.teams) {
                const user = team.users.find(user => user.userId === userId);
                if (user) {
                    return user;
                }
            }
        }
        return null;
    }

    cannotFillPosition(userId: number, targetRole: SertUserType): { cannotFill: boolean; message: string } {
        const targetSertRole = this.getSertRole(targetRole);
        const currentUserSertRole = this.findUserInSert(userId);
        if (!currentUserSertRole) {
            return { cannotFill: false, message: '' };
        }

        const currentSertRole = this.getSertRole(currentUserSertRole);
        return this.positionValidationService.cannotFillPosition(targetSertRole, currentSertRole);
    }

    onDrop(event: CdkDragDrop<any[]>, targetRole: SertUserType | null, team: SertTeamType | null) {
        const previousContainerId = event.previousContainer.id;
        const currentUser: number = event.previousContainer.data[event.previousIndex];

        if (currentUser && targetRole) {
            const cannotFillPosition = this.cannotFillPosition(currentUser, targetRole);
            if (cannotFillPosition.cannotFill) {
                this.modalService.error({
                    nzTitle: 'Cannot Fill Position',
                    nzContent: cannotFillPosition.message,
                });
                return;
            }
        }

        if (targetRole && targetRole.userId) {
            targetRole.userId = null;
            this.teamUserUpdated.emit({
                groupName: getGroupNameFromRoleId(targetRole.roleId),
                teamId: team ? team.teamId : 0,
                roleId: targetRole.roleId,
                user: targetRole,
            });
        }

        if (previousContainerId.startsWith('role-')) {
            const previousRole = this.findByUniqueId(previousContainerId);
            if (previousRole) {
                previousRole.userId = null;
            }
        }

        if (targetRole) {
            targetRole.userId = currentUser;
            this.teamUserUpdated.emit({
                groupName: getGroupNameFromRoleId(targetRole.roleId),
                teamId: team ? team.teamId : 0,
                roleId: targetRole.roleId,
                user: targetRole,
            });
        }
    }

    onRemoveUser(sertUser: SertUserType, team: SertTeamType | null): void {
        if (sertUser.userId) {
            sertUser.userId = null;
            this.teamUserUpdated.emit({
                groupName: getGroupNameFromRoleId(sertUser.roleId),
                teamId: team ? team.teamId : 0,
                roleId: sertUser.roleId,
                user: sertUser,
            });
        }
    }

    onToggleUserActive(sertUser: SertUserType, team: SertTeamType | null): void {
        this.teamUserUpdated.emit({
            groupName: getGroupNameFromRoleId(sertUser.roleId),
            teamId: team ? team.teamId : 0,
            roleId: sertUser.roleId,
            user: sertUser,
        });
    }

    canAddTeamForRole(roleId: number): boolean {
        // We have to add roleId + 1 since expandable teams First Aid Team and Search and Rescue Team are not added to sert object by default
        const sr = this.sertRoles.find(sr => sr.id === roleId + 1);
        if (!sr || !sr.expandable) {
            return false;
        }
        return true;
    }

    getRoleName(roleId: number): string {
        return this.sertRoles.find(sr => sr.id === roleId)?.name || '';
    }

    addTeamForRole(gr: SertGroupType, roleId: number) {
        // We have to add roleId + 1 since expandable teams First Aid Team and Search and Rescue Team are not added to sert object by default
        const sr = this.sertRoles.find(sr => sr.id === roleId + 1);
        if (!sr) {
            return;
        }
        const teamId = Math.max(...gr.teams.map(team => team.teamId)) + 1;
        const existingTeams = gr.teams.filter(sr => sr.roleId === roleId).length;
        // get last order no by filtering team by id and in each team check what is the max order no and use the max from one of the team
        let lastOrderNo = 0;
        for (const team of gr.teams.filter(t => t.roleId === roleId + 1)) {
            const teamMaxOrder = Math.max(...team.users.map(user => user.order), 0);
            lastOrderNo = Math.max(lastOrderNo, teamMaxOrder);
        }

        const newTeam = {
            teamId: teamId,
            teamName: `${sr.name} ${existingTeams + 1}`,
            roleId: sr.id,
            users: Array.from({ length: sr.teamStructure.members }).map((v, i) => ({
                roleId: sr.id,
                userId: null,
                order: lastOrderNo + i + 1,
                active: false,
            })),
        };
        gr.teams.push(newTeam);
        gr.teams.sort((a, b) => {
            if (a.roleId !== b.roleId) {
                return a.roleId - b.roleId;
            }
            return a.teamId - b.teamId;
        });
        this.teamAdded.emit({ groupName: gr.name, team: newTeam });
    }

    removeTeamUser(group: SertGroupType, team: SertTeamType, userIndex: number): void {
        if (userIndex >= 0) {
            const teamRemoved = team.users.splice(userIndex, 1);
            if (team.users.length <= 0) {
                this.teamRemoved.emit({ groupName: group.name, team });
                group.teams = group.teams.filter(t => t.teamId !== team.teamId);
            } else {
                this.teamUserRemoved.emit({
                    groupName: getGroupNameFromRoleId(team.roleId),
                    teamId: team.teamId,
                    roleId: team.roleId,
                    user: teamRemoved[0],
                });
            }
        }
    }

    isExpandableTeam(team: SertTeamType): boolean {
        return this.sertRoles.find(sr => sr.id === team.roleId)?.expandable || false;
    }

    syncSertUpdate(type: SyncSertUpdateType, data: SertUpdateTeam | SertUpdateTeamUser): void {
        if (type === 'team-added') {
            const gr = this.sert?.sertData.groups.find(g => g.name === (data as SertUpdateTeam).groupName);
            if (gr) {
                gr.teams.push((data as SertUpdateTeam).team);
                gr.teams.sort((a, b) => {
                    if (a.roleId !== b.roleId) {
                        return a.roleId - b.roleId;
                    }
                    return a.teamId - b.teamId;
                });
            }
        } else if (type === 'team-removed') {
            const gr = this.sert?.sertData.groups.find(g => g.name === (data as SertUpdateTeam).groupName);
            if (gr) {
                gr.teams = gr.teams.filter(t => t.teamId !== (data as SertUpdateTeam).team.teamId);
            }
        } else if (type === 'team-user-updated') {
            if (this.sert && (data as SertUpdateTeamUser).roleId === 1) {
                // Independent User
                this.sert.sertData.independentUsers[0] = (data as SertUpdateTeamUser).user;
            } else {
                const gr = this.sert?.sertData.groups.find(g => g.name === (data as SertUpdateTeamUser).groupName);
                if (gr) {
                    const team = gr.teams.find(t =>
                        t.teamId == 0 ? t.roleId === (data as SertUpdateTeamUser).roleId : t.teamId === (data as SertUpdateTeamUser).teamId
                    );
                    if (team) {
                        const userIndex = team.users.findIndex(u => u.order === (data as SertUpdateTeamUser).user.order);
                        if (userIndex !== -1) {
                            team.users[userIndex] = (data as SertUpdateTeamUser).user;
                        } else {
                            team.users.push((data as SertUpdateTeamUser).user);
                        }
                    }
                }
            }
        } else if (type === 'team-user-removed') {
            if (this.sert && (data as SertUpdateTeamUser).roleId === 1) {
                // Independent User
                this.sert.sertData.independentUsers[0].userId = null;
            } else {
                const gr = this.sert?.sertData.groups.find(g => g.name === (data as SertUpdateTeamUser).groupName);
                if (gr) {
                    const team = gr.teams.find(t =>
                        t.teamId === 0 ? t.roleId === (data as SertUpdateTeamUser).roleId : t.teamId === (data as SertUpdateTeamUser).teamId
                    );
                    if (team) {
                        const userIndex = team.users.findIndex(u => u.order === (data as SertUpdateTeamUser).user.order);
                        if (userIndex !== -1) {
                            team.users.splice(userIndex, 1);
                        }
                    }
                }
            }
        }

        // Trigger change detection to update UI
        this.cdr.detectChanges();
    }
}
