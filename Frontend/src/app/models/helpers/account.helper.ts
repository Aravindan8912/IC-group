import { DateTimeHelper } from 'src/app/utilities/date-time.helper';
import { Account } from '../account';
import { AccountUser } from '../account-user';
import { User } from '../user';
import { UserAddress } from '../user-address';
import { Roles } from './role.helper';

// RoleKeys: A type that maps Role enum keys to string type.
// It's used to extract string keys from the Role enum.
// Exclude<key, number> is used to filter out numeric values of the enum,
// ensuring that only string keys are used for type mapping.
export type RoleKeys = {
    [K in keyof typeof Roles]: K extends string ? K : never;
}[keyof typeof Roles];

// RoleProperties: A type representing dynamic properties based on Role enum.
// It creates an optional property for each role key, where each property is of type AccountUser.
// This allows dynamic assignment of user roles, where each role is a key in the object.
export type RoleProperties = {
    [key in keyof typeof Roles as Exclude<key, number>]?: AccountUser;
};

interface AccountProperty {
    account: Account;
}

// AccountStructure: Combined type that includes a fixed account property
// and dynamic role-based properties from RoleProperties.
// This type represents the client-side data structure for account information,
// where 'account' is a string, and each role is a dynamically assigned AccountUser.
export type AccountStructure = AccountProperty & RoleProperties;

// Helper function for safe assignment
export function assignRoleProperty<T extends RoleProperties, K extends keyof RoleProperties>(
    obj: T,
    key: K,
    value: RoleProperties[K]
): void {
    obj[key] = value;
}

export function getRoleProperty<T extends RoleProperties, K extends keyof RoleProperties>(obj: T, key: K): AccountUser | undefined {
    return obj[key];
}

// Convert from server to client format
export function convertToAccountStructure(account: Account, roleKeys: RoleKeys[]): AccountStructure {
    const clientData: AccountStructure = { account: account };

    // Initialize all roles with empty values
    // Initialize properties for each specified role
    roleKeys.forEach(roleKey => {
        const role = Roles[roleKey as keyof typeof Roles];
        const accountUser = new AccountUser();
        accountUser.user = new User();
        accountUser.user.address = new UserAddress();
        accountUser.roleId = Number(role);
        assignRoleProperty(clientData, roleKey, accountUser);
    });

    // Update with values from server
    (account.accountUsers || []).forEach(accountUser => {
        const roleName = Roles[accountUser.roleId] as keyof RoleProperties;
        assignRoleProperty(clientData, roleName, accountUser);
    });

    return clientData;
}

// Convert from client to server format
export function convertFromAccountStructure(clientData: AccountStructure): Account {
    // Extract the account property
    const { account } = clientData;

    // Initialize an array to hold account users
    const accountUsers: AccountUser[] = [];

    // Iterate over the roles in the client data and populate the accountUsers array
    Object.entries(clientData).forEach(([key, value]) => {
        if (key !== 'account' && value) {
            value.customData.hireDate = DateTimeHelper.formatDate(value.customData.hireDate, 'P');
            value.customData.departureDate = DateTimeHelper.formatDate(value.customData.departureDate, 'P');

            accountUsers.push(value as AccountUser);
        }
    });

    account.accountUsers = accountUsers;
    // Return the server format structure
    return account;
}

// Factory function to create a AccountStructure based on an array of roles
export function createClientAccountStructure(account: Account, roleKeys: RoleKeys[]): AccountStructure {
    const clientStructure: AccountStructure = { account };

    // Initialize properties for each specified role
    roleKeys.forEach(roleKey => {
        const role = Roles[roleKey as keyof typeof Roles];
        const accountUser = new AccountUser();
        accountUser.user = new User();
        accountUser.user.address = new UserAddress();
        accountUser.roleId = Number(role);
        assignRoleProperty(clientStructure, roleKey, accountUser);
    });

    return clientStructure;
}

export function getRoleIdFromRoleKey(roleKey: RoleKeys): number {
    const role = Roles[roleKey as keyof typeof Roles];
    return Number(role);
}
