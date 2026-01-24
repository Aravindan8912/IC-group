import { AccountAddress } from '../account-address';

export interface InvoicePdfDto {
    id: number;
    invoiceNumber?: string;
    amount?: number;
    totalAmount?: number;
    currency?: string;
    issuedDate?: Date | string;
    dueDate?: Date | string;
    account?: {
        id?: number;
        name?: string;
    };
    subscription?: {
        id?: number;
        account?: {
            id?: number;
            name?: string;
        };
        plan?: {
            id?: number;
            name?: string;
        };
    };
    additionalText?: string;
    notes?: string;
}

export interface BillToAddressDto {
    address?: AccountAddress;
}
