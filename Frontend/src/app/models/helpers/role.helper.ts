import { AccountTypeId } from './account-type.helper';

export enum Roles {
    Guest = 0,
    ICAdmin = 1,
    ICStaff = 2,
    ExecutiveOfficer = 3,
    Liaison = 4,
    BillingContact = 5,
    ITContact = 6,
    Principal = 7,
    ITAdmin = 8,
    Staff = 9,
}

export const getRoleIdsByAccountTypeId = (accountTypeId: number): number[] => {
    switch (accountTypeId) {
        case AccountTypeId.ICGroup:
            return [Roles.ICAdmin, Roles.ICStaff];
        case AccountTypeId.Client:
            return [Roles.ExecutiveOfficer, Roles.Liaison, Roles.BillingContact, Roles.ITContact];
        case AccountTypeId.District:
            return [Roles.Principal, Roles.ITAdmin, Roles.Staff];
        case AccountTypeId.School:
            return [Roles.Principal, Roles.ITAdmin, Roles.Staff];
        default:
            return [Roles.Guest];
    }
};

export const getAdminRoleIdByAccountTypeId = (accountTypeId: number): number => {
    switch (accountTypeId) {
        case AccountTypeId.ICGroup:
            return Roles.ICAdmin;
        case AccountTypeId.Client:
            return Roles.ExecutiveOfficer;
        case AccountTypeId.District:
            return Roles.Principal;
        case AccountTypeId.School:
            return Roles.Principal;
        default:
            return Roles.Guest;
    }
};

export const getAccountTypeIdByRole = (roleId: number): number => {
    switch (roleId) {
        case 1:
        case 2:
            return AccountTypeId.ICGroup;
        case 3:
        case 4:
        case 5:
        case 6:
            return AccountTypeId.Client;
        case 7:
        case 8:
        case 9:
            return AccountTypeId.School;
        default:
            return AccountTypeId.Guest;
    }
};
