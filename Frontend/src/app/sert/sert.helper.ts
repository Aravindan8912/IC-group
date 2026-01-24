import { SertRole } from '../models/sert-role';
import { SertGroupNames, SertGroup, SertType } from '../models/types/sert.type';
import { Assert } from '../utilities/assert';

export const convertToSertGroup: (sertRoles: SertRole[]) => SertGroup[] = (sertRoles: SertRole[]) => {
    const sertGroups: SertGroup[] = [];
    sertRoles
        .sort((a, b) => a.id - b.id)
        .forEach(sr => {
            const groupName = SertGroupNames[sr.groupName as keyof typeof SertGroupNames];
            let sertGroup = sertGroups.find(t => t.groupName === groupName);
            if (!sertGroup) {
                sertGroup = {
                    groupName: groupName,
                    color: getColorForSertGroup(groupName),
                    roles: [],
                    teams: [],
                };
                sertGroups.push(sertGroup);
            }
            sertGroup.roles.push(sr);
        });
    return sertGroups;
};

export const convertSertDataToSertGroups: (sertData: SertType, sertRoles: SertRole[]) => SertGroup[] = (
    sertData: SertType,
    sertRoles: SertRole[]
) => {
    const sertGroups: SertGroup[] = [];
    sertData.groups.forEach(gr => {
        const groupName = SertGroupNames[gr.name as keyof typeof SertGroupNames];
        let sertGroup = sertGroups.find(t => t.groupName === groupName);
        if (!sertGroup) {
            sertGroup = {
                groupName: groupName,
                color: getColorForSertGroup(groupName),
                roles: [],
                teams: [],
            };
            sertGroups.push(sertGroup);
        }
        sertGroup.roles = sertRoles.filter(sr => sr.groupName === sertGroup?.groupName);
        sertGroup.teams = gr.teams.map(team => ({
            teamId: team.teamId,
            teamName: Assert.isNotEmptyString(team.teamName) ? team.teamName : sertRoles.find(sr => sr.id === team.roleId)?.name || '',
            roleId: team.roleId,
            role: sertRoles.find(sr => sr.id === team.roleId) || new SertRole(),
            users: team.users,
        }));
    });
    return sertGroups;
};

export const getColorForSertGroup = (group: SertGroupNames) => {
    switch (group) {
        case SertGroupNames.Command:
            return 'text-red-500';
        case SertGroupNames.Operations:
            return 'text-blue-500';
        case SertGroupNames.Logistics:
            return 'text-emerald-500';
        case SertGroupNames.AdminAndFinance:
            return 'text-orange-500';
        case SertGroupNames.PlanningAndIntelligence:
        default:
            return 'text-black-500';
    }
};

export const parseTeamRoleId = (uniqueId: string): { teamId: number; roleId: number } => {
    // Define the regular expression pattern
    const pattern = /team-(\d+)-role-(\d+)/;

    // Use the pattern to match the input string
    const match = uniqueId.match(pattern);

    if (match) {
        const teamId = parseInt(match[1], 10);
        const roleId = parseInt(match[2], 10);
        return { teamId, roleId };
    } else {
        return { teamId: 0, roleId: 0 };
    }
};
