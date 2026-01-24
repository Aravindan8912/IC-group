import { ISearch } from '../utilities/nz-table.adapter';
import { PaymentMethod } from './payment-method';
import { Account } from './account';
import { InvoiceApiData } from '../invoice/invoice.service';

export enum PaymentStatus {
    UNPAID = 'unpaid',
    PENDING = 'pending',        // Payment initiated, awaiting Bill.com processing
    PROCESSING = 'processing',  // Payment submitted to Bill.com, awaiting settlement
    PAID = 'paid',              // Payment successfully completed
    FAILED = 'failed',          // Payment failed
    OVERDUE = 'overdue',
  }

export interface Payment {
    id: number;

  // -----------------------
  // RELATION IDS
  // -----------------------
  accountId: number;
  invoiceId: number;
  paymentMethodId: number | null;

  // -----------------------
  // NESTED OBJECTS (Optional for populated API responses)
  // -----------------------
  account?: Account;
  invoice?: InvoiceApiData;
  paymentMethod?: PaymentMethod | null;

  // -----------------------
  // PAYMENT DETAILS
  // -----------------------
  amount: number;
  paymentUrl: string | null;
  status: PaymentStatus;

  // -----------------------
  // BILL.COM INTEGRATION FIELDS
  // -----------------------
  billComPaymentId?: string | null;
  billComInvoiceId?: string | null;
  webhookEventId?: string | null;
  webhookProcessedAt?: string | null; // ISO date string
  paymentMethodType?: 'card' | 'ach' | null;
  settlementDate?: string | null; // ISO date string
  failureReason?: string | null;
  lastVerificationAttempt?: string | null; // ISO date string
  verificationAttempts?: number;

  // -----------------------
  // TIMESTAMPS
  // -----------------------
  createdAt: string; // ISO string from API
  updatedAt: string; // ISO string from API
}

export interface UpdatePaymentStatusResponse {
  payment: Payment;
  invoiceUpdated: boolean;
  paymentUpdated: boolean;
  billComInvoiceStatus: string;
}

export class PaymentSearch implements ISearch {
    fieldList: { [key: string]: string } = { accountName: 'Account Name', invoiceNumber: 'Invoice Number', paymentDate: 'Payment Date' };
    field: 'name' | 'invoiceNumber' | 'paymentDate' = 'name';
    value = '';
    isLetterSearch = false;
    records: 'active' | 'inactive' | 'all' = 'active';
    paymentStatus?: 'paid' | 'unpaid' | 'overdue' | 'all';
}
