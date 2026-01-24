export type ExternalUser = {
    name: string;
    organization: string;
};

export interface ExternalUsersArrayOptions {
    allowEmptyArray?: boolean;
    requireName?: boolean;
    requireOrganization?: boolean;
    enableAutocomplete?: boolean;
    nameOptions?: Array<string>;
    organizationOptions?: Array<string>;
}
