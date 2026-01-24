import { ISearch } from '../utilities/nz-table.adapter';

export interface InvoiceData {
    id: number;
    invoiceNumber: string;
    clientName: string;
    amount: number;
    issuedDate: Date;
    dueDate: Date;
    status: 'Draft' | 'Sent' | 'Pending' | 'Paid' | 'Overdue' | 'Cancelled';
    subscriptionPlan: string;
    paymentMethod: string;
    paymentMethodId?: number;
    statusColor?: string;
}

export class InvoiceSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name', plan: 'Plan', invoiceNumber: 'Invoice Number' };
    field: 'name' | 'plan' | 'invoiceNumber' = 'name';
    value = '';
    isLetterSearch = false;
    records: string = 'all'; // Can be 'Draft', 'Sent', 'Pending', 'Paid', 'Overdue', 'Cancelled', 'all'
    
}
