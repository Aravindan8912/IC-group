import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { NumberHelper } from '../utilities/number.helper';
import { Account } from '../models/account';
import { AccountStructure, RoleKeys, convertToAccountStructure, getRoleProperty } from '../models/helpers/account.helper';
import { AccountService } from '../account/account.service';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { NzMessageService } from 'ng-zorro-antd/message';

@Component({
    templateUrl: './client-view.component.html',
})
export class ClientViewComponent implements OnInit {
    accountId: number;
    accountStructure: AccountStructure | null = null;
    contractPdfUrl: string | null = null;
    safeContractPdfUrl: SafeResourceUrl | null = null;
    hasContractPdfInDb = false;
    contractPdfPath: string | null = null;
    contractPdfName: string | null = null;
    isPdfModalVisible = false;
    isDeletingContractPdf = false;

    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private service: AccountService,
        private authService: AuthService,
        private message: NzMessageService,
        private sanitizer: DomSanitizer,
    ) {
        const accountTypeId = this.authService.getAccountTypeId();
        if (accountTypeId === AccountTypeId.Client) {
            this.accountId = this.authService.getAccountId();
        } else {
            // For admin or other roles, get accountId from route params
            this.accountId = NumberHelper.toNumber(this.activatedRoute.parent?.snapshot.params['clientId']) || 0;
        }
    }

    ngOnInit(): void {
        if (this.accountId === 0) {
            this.message.error('Account ID is missing. Cannot load client details.');
            return;
        }
        this.service.get(this.accountId).subscribe({
            next: (account: Account) => {
            this.accountStructure = convertToAccountStructure(account, ['ExecutiveOfficer', 'Liaison', 'BillingContact', 'ITContact']);
            
            // Check for contract PDF at both account level and address level
            const contractPdfInDb = account.contractPdf || account.addresses?.[0]?.contractPdf;
            this.hasContractPdfInDb = !!(contractPdfInDb && contractPdfInDb.trim() !== '');
            this.contractPdfPath = contractPdfInDb || null;
            this.contractPdfName = contractPdfInDb ? this.extractFileName(contractPdfInDb) : null;
            },
            error: (error) => {
                console.error('Error loading client account:', error);
                this.message.error('Failed to load client details. Please try again.');
            }
        });
    }

    userExist(rolekey: RoleKeys): boolean {
        if (!this.accountStructure) {
            return false;
        }
        const au = getRoleProperty(this.accountStructure, rolekey);
        return au && au.userId > 0 ? true : false;
    }

    loadContractPdfUrl(): void {
        this.service.getContractPdf(this.accountId).subscribe({
            next: (signedUrl: string) => {
                if (signedUrl && signedUrl.trim() !== '') {
                    this.contractPdfUrl = signedUrl;
                    this.safeContractPdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(signedUrl);
                }
            },
            error: (error) => {
                console.error('Error loading contract PDF:', error);
                this.contractPdfUrl = null;
                this.safeContractPdfUrl = null;
                if (this.isPdfModalVisible) {
                    this.message.error('Failed to load PDF. Please try again.');
                }
            },
        });
    }

    openPdfModal(): void {
        if (!this.hasContractPdfInDb) {
            return;
        }
        
        // Open modal immediately
        this.isPdfModalVisible = true;
        
        // Load the PDF URL if not already loaded
        if (!this.contractPdfUrl) {
            this.loadContractPdfUrl();
        }
    }

    closePdfModal(): void {
        this.isPdfModalVisible = false;
    }

    deleteContractPdf(): void {
        if (!this.hasContractPdfInDb && !this.contractPdfUrl) {
            return;
        }

        this.isDeletingContractPdf = true;
        
        this.service.deleteContractPdf(this.accountId).subscribe({
            next: () => {
                this.message.success('Contract PDF deleted successfully');
                // Reset contract PDF related properties
                this.hasContractPdfInDb = false;
                this.contractPdfUrl = null;
                this.safeContractPdfUrl = null;
                this.contractPdfPath = null;
                this.contractPdfName = null;
                // Reload account data to reflect the change
                this.service.get(this.accountId).subscribe((account: Account) => {
                    this.accountStructure = convertToAccountStructure(account, ['ExecutiveOfficer', 'Liaison', 'BillingContact', 'ITContact']);
                    // Check for contract PDF at both account level and address level
                    const contractPdfInDb = account.contractPdf || account.addresses?.[0]?.contractPdf;
                    this.hasContractPdfInDb = !!(contractPdfInDb && contractPdfInDb.trim() !== '');
                    this.contractPdfPath = contractPdfInDb || null;
                    this.contractPdfName = contractPdfInDb ? this.extractFileName(contractPdfInDb) : null;
                });
                this.isDeletingContractPdf = false;
            },
            error: (error) => {
                console.error('Delete contract PDF error:', error);
                this.message.error('Failed to delete contract PDF');
                this.isDeletingContractPdf = false;
            },
        });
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