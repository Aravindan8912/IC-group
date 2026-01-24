import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { NzUploadChangeParam, NzUploadFile } from 'ng-zorro-antd/upload';
import { Observable, Subscription, forkJoin, throwError } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import { State } from '../models/state';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { AccountService } from '../account/account.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { StateService } from '../shared/services/state.service';
import {
    AccountStructure,
    RoleKeys,
    RoleProperties,
    convertFromAccountStructure,
    convertToAccountStructure,
    getRoleIdFromRoleKey,
    getRoleProperty,
} from '../models/helpers/account.helper';
import { Account } from '../models/account';
import { NumberHelper } from '../utilities/number.helper';
import { Assert } from '../utilities/assert';
import { Roles } from '../models/helpers/role.helper';
import * as urls from '../utilities/urls';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { AuthService } from '../auth/auth.service';

@Component({
    templateUrl: './client-edit.component.html',
})
export class ClientEditComponent implements OnInit, OnDestroy {
    states: State[] = [];
    form!: FormGroup;
    contractPdfUploadUrl = '';
    contractPdfFileList: NzUploadFile[] = [];
    private pendingPdfFile: File | null = null; // Store file temporarily until save
    contractPdfUrl: string | null = null;
    safeContractPdfUrl: SafeResourceUrl | null = null;
    isLoadingContractPdf = false;
    hasContractPdfInDb = false;
    contractPdfPath: string | null = null;
    contractPdfName: string | null = null;
    isPdfModalVisible = false;
    isDeletingContractPdf = false;
    private subscriptions: Array<Subscription> = [];
    private accountId!: number;
    private accountStructure: AccountStructure;
    private roleKeys: RoleKeys[] = ['ExecutiveOfficer', 'Liaison', 'BillingContact', 'ITContact'];

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private stateService: StateService,
        private service: AccountService,
        private message: NzNotificationService,
        private sanitizer: DomSanitizer,
        private authService: AuthService,
        private httpClient: HttpClient
    ) {
        // Get accountId based on user type (same logic as client-view.component.ts)
        const accountTypeId = this.authService.getAccountTypeId();
        if (accountTypeId === AccountTypeId.Client) {
            // For client-side users, get accountId from auth service
            this.accountId = this.authService.getAccountId();
        } else {
            // For admin or other roles, get accountId from route params
            this.accountId = NumberHelper.toNumber(this.activatedRoute.parent?.snapshot.params['clientId']) || 0;
        }
        const account = this.activatedRoute.parent?.snapshot.data['client'] || new Account();
        this.accountStructure = convertToAccountStructure(account, this.roleKeys);
        this.form = this.fb.group({
            account: this.fb.group({
                id: [null, Validators.required],
                parentAccountId: [null],
                accountTypeId: [AccountTypeId.Client, Validators.required],
                name: ['', [Validators.required]],
                gradeFrom: [''],
                gradeTo: [''],
                enrollments: [0],
                addresses: [[], [Validators.min(1)]],
                onboardingStatus: [{}],
            }),
            contractPdf: [null],
        });
    }

    ngOnInit(): void {
        // Validate accountId before proceeding (same as client-view.component.ts)
        if (this.accountId === 0) {
            this.message.error(Messages.error, 'Account ID is missing. Cannot load client details.', {
                nzKey: 'key',
            });
            return;
        }

        // Set upload URL with accountId
        this.contractPdfUploadUrl = urls.AccountUrls.uploadContractPdf(this.accountId);
        
        forkJoin([this.stateService.getAll(), this.service.get(this.accountId)]).subscribe({
            next: ([states, account]) => {
                this.states = states;
                this.accountStructure = convertToAccountStructure(account, this.roleKeys);
                this.form.patchValue(this.accountStructure);
                
                // Load contract PDF from account or first address if exists
                const contractPdfInDb = account.contractPdf || account.addresses?.[0]?.contractPdf;
                this.hasContractPdfInDb = !!(contractPdfInDb && contractPdfInDb.trim() !== '');
                this.contractPdfPath = contractPdfInDb || null;
                this.contractPdfName = contractPdfInDb ? this.extractFileName(contractPdfInDb) : null;
                
                if (contractPdfInDb) {
                    this.form.patchValue({
                        contractPdf: contractPdfInDb
                    });
                    
                    // Initialize file list with existing PDF
                    const existingFile: NzUploadFile = {
                        uid: String(Date.now()),
                        name: this.contractPdfName || 'Contract PDF',
                        status: 'done',
                        url: contractPdfInDb,
                    };
                    this.contractPdfFileList = [existingFile];
                    
                    // Load contract PDF URL for viewing
                    if (this.hasContractPdfInDb) {
                        this.isLoadingContractPdf = true;
                        this.loadContractPdfUrl();
                    }
                }
                
                (account.accountUsers || []).forEach(accountUser => {
                    const roleName = Roles[accountUser.roleId] as keyof RoleProperties;
                    this.addUser(roleName);
                });
            },
        });
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    addUser(roleKey: RoleKeys): void {
        if (Assert.isNotNull(this.form.controls[roleKey])) {
            return;
        }
        this.form.addControl(roleKey, new FormControl(getRoleProperty(this.accountStructure, roleKey), [Validators.required]));
    }

    removeUser(roleKey: RoleKeys): void {
        if (Assert.isNull(this.form.controls[roleKey])) {
            return;
        }
        this.form.removeControl(roleKey);
    }

    userExist(roleKey: RoleKeys): boolean {
        return Assert.isNotNull(this.form.controls[roleKey]);
    }

    getRoleId(roleKey: RoleKeys): number {
        return getRoleIdFromRoleKey(roleKey);
    }

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.form);
        if (!this.form.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        const formValue = this.form.getRawValue();
        const accountToUpdate = convertFromAccountStructure(formValue);
        const pdfFile = this.pendingPdfFile;
        
        // Upload PDF file first if one was selected
        if (pdfFile) {
            this.uploadContractPdf(this.accountId, pdfFile).subscribe({
                next: (updatedAccount) => {
                    // Update form control with the uploaded PDF URL
                    const contractPdfPath = updatedAccount?.contractPdf || updatedAccount?.addresses?.[0]?.contractPdf;
                    if (contractPdfPath && accountToUpdate.addresses && accountToUpdate.addresses.length > 0) {
                        accountToUpdate.addresses[0].contractPdf = contractPdfPath;
                    }
                    
                    // Now save the account
                    this.saveAccount(accountToUpdate);
                },
                error: (error) => {
                    console.error('PDF upload error:', error);
                    this.message.error(Messages.error, 'Failed to upload contract PDF. Please try again.', {
                        nzKey: 'key',
                    });
                }
            });
        } else {
            // No file to upload, just save the account
            // Handle existing contract PDF or removal
            if (formValue.contractPdf && accountToUpdate.addresses && accountToUpdate.addresses.length > 0) {
                accountToUpdate.addresses[0].contractPdf = formValue.contractPdf;
            } else if (formValue.contractPdf === null && accountToUpdate.addresses && accountToUpdate.addresses.length > 0) {
                // Clear contract PDF if removed
                accountToUpdate.addresses[0].contractPdf = '';
            }
            
            this.saveAccount(accountToUpdate);
        }
    }

    private saveAccount(accountToUpdate: Account): void {
        this.service.update(this.accountId, accountToUpdate).subscribe({
            next: () => {
                // Clear pending file after successful save
                this.pendingPdfFile = null;
                
                this.message.success(Messages.accountCreateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../view'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.form),
        });
    }

    cancel(): void {
        this.router.navigate(['../view'], { relativeTo: this.activatedRoute });
    }

    deleteContractPdf(filePath: string): void {
        // Delete file from server if needed
        // For now, just remove from form
        this.form.patchValue({ contractPdf: null });
    }

    loadContractPdfUrl(): void {
        if (this.isLoadingContractPdf) {
            return;
        }

        this.isLoadingContractPdf = true;
        this.service.getContractPdf(this.accountId).subscribe({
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

    deleteContractPdfFromView(): void {
        if (!this.hasContractPdfInDb && !this.contractPdfUrl) {
            return;
        }

        this.isDeletingContractPdf = true;
        
        this.service.deleteContractPdf(this.accountId).subscribe({
            next: () => {
                this.message.success(Messages.accountCreateSuccess, '', {
                    nzKey: 'key',
                });
                // Reset contract PDF related properties
                this.hasContractPdfInDb = false;
                this.contractPdfUrl = null;
                this.safeContractPdfUrl = null;
                this.contractPdfPath = null;
                this.contractPdfName = null;
                // Remove from form
                this.form.patchValue({ contractPdf: null });
                this.isDeletingContractPdf = false;
            },
            error: (error) => {
                console.error('Delete contract PDF error:', error);
                this.message.error(Messages.error, 'Failed to delete contract PDF', {
                    nzKey: 'key',
                });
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

    get isICGroup(): boolean {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup;
    }

    beforeUploadContractPdf = (file: File | NzUploadFile): boolean => {
        // Handle both File and NzUploadFile types
        const actualFile = file instanceof File ? file : (file as NzUploadFile).originFileObj;
        const fileName = file instanceof File ? file.name : (file as NzUploadFile).name;
        const fileType = file instanceof File ? file.type : (file as NzUploadFile).type;
        const fileSize = file instanceof File ? file.size : (file as NzUploadFile).size || 0;
        
        if (!actualFile) {
            return false;
        }
        
        const isPdf = fileType === 'application/pdf' || (fileName && fileName.toLowerCase().endsWith('.pdf'));
        if (!isPdf) {
            this.message.error(Messages.error, 'Only PDF files are allowed', {
                nzKey: 'key',
            });
            return false;
        }
        
        // Store the file temporarily (won't upload until save button is clicked)
        this.pendingPdfFile = actualFile;
        const fileItem: NzUploadFile = {
            uid: String(Date.now()),
            name: fileName || 'document.pdf',
            status: 'done',
            size: fileSize,
            type: fileType,
            originFileObj: actualFile,
        };
        this.contractPdfFileList = [fileItem];
        
        // Prevent automatic upload - we'll upload when save button is clicked
        return false;
    };

    handleContractPdfChange(info: NzUploadChangeParam): void {
        if (info.type === 'removed') {
            this.contractPdfFileList = [];
            this.form.patchValue({ contractPdf: null });
            this.pendingPdfFile = null;
            this.hasContractPdfInDb = false;
            this.contractPdfPath = null;
            this.contractPdfName = null;
            this.contractPdfUrl = null;
            this.safeContractPdfUrl = null;
        } else if (info.type === 'error') {
            // Handle upload errors - this shouldn't happen since we prevent upload
            this.message.error(Messages.error, `${info.file.name} file upload failed`, {
                nzKey: 'key',
            });
            this.contractPdfFileList = this.contractPdfFileList.filter(f => f.uid !== info.file.uid);
        }
        // Note: We don't handle 'done' status here since upload happens on save button click
    }

    private uploadContractPdf(accountId: number, file: File): Observable<Account> {
        if (!file) {
            return throwError(() => new Error('File is required for upload'));
        }
        
        const formData = new FormData();
        formData.append('file', file, file.name);
        
        const uploadUrl = urls.AccountUrls.uploadContractPdf(accountId);
        
        return this.httpClient.post<Account>(uploadUrl, formData, {
            reportProgress: false,
        }).pipe(
            timeout(600000), // 10 minutes timeout
            catchError(error => {
                console.error('Contract PDF upload error:', error);
                return throwError(() => error);
            })
        );
    }
}
