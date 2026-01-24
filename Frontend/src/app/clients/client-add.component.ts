import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { NzUploadChangeParam, NzUploadFile } from 'ng-zorro-antd/upload';
import { Observable } from 'rxjs';
import { catchError, timeout } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { Subscription } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { State } from '../models/state';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { AccountService } from '../account/account.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { StateService } from '../shared/services/state.service';
import {
    RoleKeys,
    convertFromAccountStructure,
    createClientAccountStructure,
    getRoleIdFromRoleKey,
    getRoleProperty,
} from '../models/helpers/account.helper';
import { Account } from '../models/account';
import { Assert } from '../utilities/assert';
import * as urls from '../utilities/urls';

@Component({
    templateUrl: './client-add.component.html',
})
export class ClientAddComponent implements OnInit, OnDestroy {
    states: State[] = [];
    form!: FormGroup;
    contractPdfFileList: NzUploadFile[] = [];
    contractPdfUploadUrl = ''; // Will be set after account creation
    private pendingPdfFile: File | null = null; // Store file temporarily until account is created
    private subscriptions: Array<Subscription> = [];
    private accountStructure = createClientAccountStructure(new Account(), ['ExecutiveOfficer', 'Liaison', 'BillingContact', 'ITContact']);

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private stateService: StateService,
        private service: AccountService,
        private message: NzNotificationService,
        private httpClient: HttpClient
    ) {
        this.form = this.fb.group({
            account: this.fb.group({
                parentAccountId: [null],
                accountTypeId: [AccountTypeId.Client, Validators.required],
                name: ['', [Validators.required]],
                gradeFrom: [''],
                gradeTo: [''],
                enrollments: [0],
                addresses: [[], [Validators.min(1)]],
            }),
            contractPdf: [null],
        });
    }

    ngOnInit(): void {
        this.stateService.getAll().subscribe((states: State[]) => {
            this.states = states;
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
        const accountToCreate = convertFromAccountStructure(formValue);
        const contractPdfValue = formValue.contractPdf;
        const pdfFile = this.pendingPdfFile;
        
        // Don't include contractPdf in account creation - will upload separately after account is created
        // Clear contractPdf from accountToCreate if it exists
        if (accountToCreate.addresses && accountToCreate.addresses.length > 0) {
            accountToCreate.addresses[0].contractPdf = '';
        }
        
        this.service.create(accountToCreate).subscribe({
            next: (createdAccount: Account) => {
                const accountId = createdAccount.id;
                
                if (!accountId) {
                    this.message.error('Failed to get account ID after creation', '');
                    return;
                }

                // Set upload URL after account creation
                this.contractPdfUploadUrl = urls.AccountUrls.uploadContractPdf(accountId);
                
                // Upload PDF file if one was selected (either from pending file or from form value)
                if (pdfFile) {
                    this.uploadContractPdf(accountId, pdfFile).subscribe({
                        next: (updatedAccount) => {
                            // Update form control with the uploaded PDF URL
                            if (updatedAccount.addresses && updatedAccount.addresses.length > 0 && updatedAccount.addresses[0].contractPdf) {
                                this.form.patchValue({ contractPdf: updatedAccount.addresses[0].contractPdf });
                            }
                            this.message.success(Messages.accountCreateSuccess, '', {
                                nzKey: 'key',
                            });
                            this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
                        },
                        error: (error) => {
                            console.error('PDF upload error:', error);
                            // Still show success for account creation, but warn about PDF
                            this.message.warning('Account created successfully, but contract PDF upload failed. You can upload it later.', '');
                            this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
                        }
                    });
                } else if (contractPdfValue) {
                    // If contractPdf is already set (uploaded successfully before account creation somehow), update account
                    if (accountToCreate.addresses && accountToCreate.addresses.length > 0) {
                        accountToCreate.addresses[0].contractPdf = contractPdfValue;
                        this.service.update(accountId, accountToCreate).subscribe({
                            next: () => {
                                this.message.success(Messages.accountCreateSuccess, '', {
                                    nzKey: 'key',
                                });
                                this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
                            },
                            error: (error) => {
                                console.error('Failed to update account with contract PDF:', error);
                                this.message.success(Messages.accountCreateSuccess, '', {
                                    nzKey: 'key',
                                });
                                this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
                            }
                        });
                    } else {
                        this.message.success(Messages.accountCreateSuccess, '', {
                            nzKey: 'key',
                        });
                        this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
                    }
                } else {
                    this.message.success(Messages.accountCreateSuccess, '', {
                        nzKey: 'key',
                    });
                    this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
                }
            },
            error: error => CommonFunctions.setFormError(error, this.form),
        });
    }

    cancel(): void {
        this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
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
            this.message.error('Only PDF files are allowed', '');
            return false;
        }
        
        // Store the file temporarily (won't upload until account is created)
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
        
        return false; // Prevent automatic upload - we'll upload after account creation
    };

    handleContractPdfChange(info: NzUploadChangeParam): void {
        if (info.type === 'removed') {
            this.contractPdfFileList = [];
            this.form.patchValue({ contractPdf: null });
            this.pendingPdfFile = null;
        } else if (info.type === 'error') {
            // Handle upload errors - this shouldn't happen since we prevent upload
            this.message.error(`${info.file.name} file upload failed`, '');
            this.contractPdfFileList = this.contractPdfFileList.filter(f => f.uid !== info.file.uid);
        }
    }

    deleteContractPdf(filePath: string): void {
        // Remove the file from form control and clear pending file
        this.contractPdfFileList = [];
        this.form.patchValue({ contractPdf: null });
        this.pendingPdfFile = null;
    }

    private uploadContractPdf(accountId: number, file: File): Observable<Account> {
        if (!file) {
            throw new Error('File is required for upload');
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