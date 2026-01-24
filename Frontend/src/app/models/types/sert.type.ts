import { SertRole } from '../sert-role';

export enum SertGroupNames {
    Command = 'Command',
    Operations = 'Operations',
    PlanningAndIntelligence = 'PlanningAndIntelligence',
    Logistics = 'Logistics',
    AdminAndFinance = 'AdminAndFinance',
}

export type ExpandableTeamStructure = {
    teams: number;
    members: number;
};

export type SertRoleAutoFillRule = {
    priority: number;
    position: string;
};

export type SertUserType = {
    roleId: number;
    userId: number | null;
    order: number;
    active: boolean;
};

export type SertTeamType = {
    teamId: number;
    teamName: string;
    roleId: number;
    users: SertUserType[];
};

export type SertGroupType = {
    name: SertGroupNames;
    teams: SertTeamType[];
};

export type SertType = {
    independentUsers: SertUserType[];
    groups: SertGroupType[];
};

export type SertTeam = {
    teamId: number;
    teamName: string;
    roleId: number;
    role: SertRole;
    users: SertUserType[];
};

export type SertGroup = {
    groupName: SertGroupNames;
    color: string;
    roles: SertRole[];
    teams: SertTeam[];
};

export type SyncSertUpdateType = 'team-added' | 'team-removed' | 'team-user-updated' | 'team-user-removed';
export type SertUpdateTeam = { groupName: SertGroupNames; team: SertTeamType };
export type SertUpdateTeamUser = { groupName: SertGroupNames; teamId: number; roleId: number; user: SertUserType };

export const getGroupNameFromRoleId = (roleId: number): SertGroupNames => {
    if (roleId >= 1 && roleId <= 4) {
        return SertGroupNames.Command;
    } else if (roleId >= 5 && roleId <= 19) {
        return SertGroupNames.Operations;
    } else if (roleId >= 20 && roleId <= 24) {
        return SertGroupNames.PlanningAndIntelligence;
    } else if (roleId >= 25 && roleId <= 30) {
        return SertGroupNames.Logistics;
    } else if (roleId >= 31 && roleId <= 37) {
        return SertGroupNames.AdminAndFinance;
    } else {
        throw new Error(`Unknown roleId: ${roleId}`);
    }
};
