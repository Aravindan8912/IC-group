export class SISDetail {
    id!: number;
    accountId!: number;
    school_name?: string;
    apiDomain!: string;
    apiUsername!: string;
    apiPassword!: string;
    sisSchoolId?: number | null;
    parentAccountId?: number | null;
    apiKey?: string | null;
    createdBy?: number;
    updatedBy?: number;
    createdDate?: Date;
    updatedDate?: Date;

    constructor() {}
}

export class SISDetailCreate {
    parentAccountId!: number;
    accountId?: number;
    sisId?: number | null;
    apiDomain!: string;
    apiUsername!: string;
    apiPassword!: string;
    apiKey?: string;
    accountSisSchoolMapping?: { [accountId: number]: number | null };
}

export class SISDetailUpdate {
    apiDomain?: string;
    apiUsername?: string;
    apiPassword?: string;
    sisSchoolId?: number | null;
    apiKey?: string | null;
}



