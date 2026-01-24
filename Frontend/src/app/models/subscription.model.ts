import { ISearch } from '../utilities/nz-table.adapter';

export interface SubscriptionModel {
    id?: number;
    accountId?: number;
    planId?: number;
    status?: 'Active' | 'Suspended' | 'Cancelled' | 'Trial';
    startDate?: string;
    endDate?: string;
    daysUntilExpiry?: number | null;
    noOfSchool?: number | null;
    lastPaymentDate?: string | null;
    nextPaymentDate?: string | null;
    remainingDueDate?: number | null;
    amountPaid?: number | null;
    paymentMethodId?: number | null;
    account?: { id: number; name: string };
    plan?: { id: number; name: string };
    paymentMethod?: { id: number; name: string };
}

export class SubscriptionSearch implements ISearch {
    fieldList: { [key: string]: string } = { name: 'Name', plan: 'Plan' };
    field: 'name' | 'plan' = 'name';
    value = '';
    isLetterSearch = false;
    records: string = 'all'; // UI filter (Active, Expired, all) - reused by toolbar
    statusFilter: 'Active' | 'Expired' | 'all' = 'all';
    accountId?: number;
}