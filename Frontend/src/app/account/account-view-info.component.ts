import { Component, Inject, Input, OnInit, Optional } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { Account } from '../models/account';
import { AccountStructure, convertToAccountStructure } from '../models/helpers/account.helper';
import { AccountService } from './account.service';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { NZ_MODAL_DATA } from 'ng-zorro-antd/modal';

type AccountInfoModalData = {
    accountId: number;
};
@Component({
    selector: 'app-account-view-info',
    templateUrl: './account-view-info.component.html',
})
export class AccountViewInfoComponent implements OnInit {
    @Input() accountId = 0;

    accountStructure: AccountStructure | null = null;
    account: Account | null = null;
    contractPdfUrl: string | null = null;
    safeContractPdfUrl: SafeResourceUrl | null = null;
    isLoadingContractPdf = false;
    hasContractPdfInDb = false;
    contractPdfPath: string | null = null;
    contractPdfName: string | null = null;
    isPdfModalVisible = false;

    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    get effectiveAccountId(): number {
        const accountTypeId = this.authService.getAccountTypeId();
        if (accountTypeId === AccountTypeId.Client) {
            return this.authService.getAccountId();
        }
        return this.accountId || this.modalData?.accountId || 0;
    }

    constructor(
        private service: AccountService,
        private authService: AuthService,
        private sanitizer: DomSanitizer,
        @Optional() @Inject(NZ_MODAL_DATA) private modalData: AccountInfoModalData
    ) {}

    ngOnInit(): void {
        const id = this.effectiveAccountId;
        if (id === 0) {
            console.error('Account ID is missing. Cannot load account info.');
            return;
        }
        this.service.get(id).subscribe({
            next: (account) => {
                this.accountStructure = convertToAccountStructure(account, ['Principal', 'ITAdmin']);
                this.account = this.accountStructure.account;
                
                // Check for contract PDF
                const contractPdfInDb = account.contractPdf || account.addresses?.[0]?.contractPdf;
                this.hasContractPdfInDb = !!(contractPdfInDb && contractPdfInDb.trim() !== '');
                this.contractPdfPath = contractPdfInDb || null;
                this.contractPdfName = contractPdfInDb ? this.extractFileName(contractPdfInDb) : null;
                
                // Load contract PDF URL if it exists
                if (this.hasContractPdfInDb) {
                    this.isLoadingContractPdf = true;
                    this.loadContractPdfUrl();
                }
            },
            error: (error) => {
                console.error('Error loading account info:', error);
                // Optionally show a user-friendly message
            }
        });
    }

    loadContractPdfUrl(): void {
        if (this.isLoadingContractPdf) {
            return;
        }

        const id = this.effectiveAccountId;
        if (id === 0) {
            return;
        }

        this.isLoadingContractPdf = true;
        this.service.getContractPdf(id).subscribe({
            next: (signedUrl: string) => {
                if (signedUrl && signedUrl.trim() !== '') {
                    this.contractPdfUrl = signedUrl;
                    this.safeContractPdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(signedUrl);
                }
                this.isLoadingContractPdf = false;
            },
            error: (error) => {
                // Silently handle all errors - don't show any toast notifications
                // Just reset the loading state
                this.isLoadingContractPdf = false;
                this.contractPdfUrl = null;
            },
        });
    }

    openPdfModal(): void {
        if (this.contractPdfUrl) {
            this.isPdfModalVisible = true;
        }
    }

    closePdfModal(): void {
        this.isPdfModalVisible = false;
    }

    private extractFileName(path: string): string {
        if (!path) {
            return '';
        }
        // Extract filename from path (handles both forward and backslashes)
        const parts = path.split(/[/\\]/);
        return parts[parts.length - 1] || path;
    }
}