import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { NumberHelper } from '../utilities/number.helper';
import { SISService } from './sis.service';
import { SISDetail, SISDetailCreate, SISDetailUpdate } from '../models/sis-detail';
import { AccountService } from '../account/account.service';
import { Account, AccountSearch } from '../models/account';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    templateUrl: './sis-form.component.html',
    styles: [`
        ::ng-deep .no-arrows .ant-input-number-handler-wrap {
            display: none;
        }
    `]
})
export class SISFormComponent implements OnInit {
    clientId: number;
    allSchools: Account[] = [];
    selectedSchools: Account[] = [];
    selectedSchoolId: number | null = null;
    showApiPassword = false;
    targetAccountId: number | null = null;
    targetSisDetailId: number | null = null;
    targetSchoolName = '';
    singleSisSchoolId: number | null = null;
    sisDetail: SISDetailCreate;
    loading = false;
    loadingSchools = false;
    accountSisSchoolMapping: { [accountId: number]: number | null } = {};
    existingSISRecords: { [accountId: number]: number } = {}; // Maps accountId to SIS detail ID
    originalSisSchoolIds: { [accountId: number]: number | null } = {}; // Track original values
    modifiedSchools: Set<number> = new Set(); // Track which schools were modified
    apiCredentialsModified = false; // Track if API credentials changed
    isEditMode = false;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: SISService,
        private accountService: AccountService,
        private message: NzNotificationService
    ) {
        this.clientId = NumberHelper.toNumber(this.activatedRoute.parent?.snapshot.params['clientId']) || 0;
        const qp = this.activatedRoute.snapshot.queryParamMap;
        this.targetAccountId = NumberHelper.toNumber(qp.get('accountId')) || null;
        this.targetSisDetailId = NumberHelper.toNumber(qp.get('sisDetailId')) || null;
        this.sisDetail = {
            parentAccountId: this.clientId,
            apiDomain: '',
            apiUsername: '',
            apiPassword: '',
            apiKey: '',
            accountSisSchoolMapping: {},
        };
    }

    ngOnInit(): void {
        this.loadSchools();
    }

    loadSchools(): void {
        this.loadingSchools = true;
        const tableSearch = new NzTableSearch<AccountSearch>(new AccountSearch(), 'name');
        tableSearch.search.parentAccountId = this.clientId;
        tableSearch.search.accountTypeIds = [AccountTypeId.School];
        tableSearch.pageSize = 1000;
        
        this.accountService.getAll(tableSearch).subscribe({
            next: (response) => {
                this.allSchools = response.data || [];
                this.loadingSchools = false;
                this.setTargetSchoolName();
                // Load existing SIS records after schools are loaded
                this.loadExistingSISRecords();
            },
            error: (error) => {
                this.message.error('Failed to load schools', '');
                this.loadingSchools = false;
            },
        });
    }

    onSchoolChange(schoolId: number | null): void {
        if (!schoolId) return;
        
        const school = this.allSchools.find(s => s.id === schoolId);
        if (school && !this.selectedSchools.find(s => s.id === schoolId)) {
            this.selectedSchools.push(school);
            this.accountSisSchoolMapping[schoolId] = null;
            
            // Clear dropdown immediately
            setTimeout(() => {
                this.selectedSchoolId = null;
            }, 0);
        }
    }

    removeSchool(schoolId: number): void {
        this.selectedSchools = this.selectedSchools.filter(s => s.id !== schoolId);
        delete this.accountSisSchoolMapping[schoolId];
        delete this.existingSISRecords[schoolId];
    }

    removeSisId(schoolId: number): void {
        // Check if there's an existing SIS record for this school
        const sisRecordId = this.existingSISRecords[schoolId];
        
        if (sisRecordId) {
            // If record exists, call PATCH API to set sisSchoolId to null
            const updateData: SISDetailUpdate = {
                sisSchoolId: null
            };
            
            this.service.update(sisRecordId, updateData).subscribe({
                next: () => {
                    this.message.success('SIS ID removed successfully', '');
                    // Remove the school from the selected schools list
                    this.selectedSchools = this.selectedSchools.filter(s => s.id !== schoolId);
                    // Clear the value in the mapping
                    delete this.accountSisSchoolMapping[schoolId];
                    // Update original value to track the change
                    this.originalSisSchoolIds[schoolId] = null;
                    // Remove from modified schools since the change is already saved
                    this.modifiedSchools.delete(schoolId);
                },
                error: (error) => {
                    this.message.error('Failed to remove SIS ID', '');
                    console.error('Error removing SIS ID:', error);
                }
            });
        } else {
            // If no existing record, just remove the school from the list
            this.selectedSchools = this.selectedSchools.filter(s => s.id !== schoolId);
            delete this.accountSisSchoolMapping[schoolId];
            // Remove from modified schools
            this.modifiedSchools.delete(schoolId);
        }
    }

    onSisIdChange(schoolId: number, value: number | null): void {
        // Store the value (including null for cleared fields)
        const newValue = value || null;
        this.accountSisSchoolMapping[schoolId] = newValue;
        
        // Check if this school was modified
        const originalValue = this.originalSisSchoolIds[schoolId];
        
        // If field is cleared (null) and there's an existing SIS record, trigger PATCH immediately
        if (newValue === null && this.existingSISRecords[schoolId]) {
            const sisRecordId = this.existingSISRecords[schoolId];
            const updateData: SISDetailUpdate = {
                sisSchoolId: null
            };
            
            this.service.update(sisRecordId, updateData).subscribe({
                next: () => {
                    this.message.success('SIS ID cleared and saved', '');
                    // Remove the entry from the list after saving null
                    this.selectedSchools = this.selectedSchools.filter(s => s.id !== schoolId);
                    delete this.accountSisSchoolMapping[schoolId];
                    // Update original value to track the change
                    this.originalSisSchoolIds[schoolId] = null;
                    // Remove from modified schools since change is already saved
                    this.modifiedSchools.delete(schoolId);
                },
                error: (error) => {
                    this.message.error('Failed to clear SIS ID', '');
                    console.error('Error clearing SIS ID:', error);
                }
            });
        } else {
            // For new values or no existing record
            // Keep the entry in the list even if value is null (for new entries)
            if (originalValue !== newValue) {
                this.modifiedSchools.add(schoolId);
            } else {
                this.modifiedSchools.delete(schoolId);
            }
        }
    }

    onApiFieldChange(): void {
        // Mark that API credentials were modified
        this.apiCredentialsModified = true;
    }

    removeSchoolFromList(schoolId: number): void {
        // Remove from selected schools list (UI only)
        this.selectedSchools = this.selectedSchools.filter(s => s.id !== schoolId);
        // Keep the mapping in accountSisSchoolMapping for the update
    }

    getAvailableSchools(): Account[] {
        return this.allSchools.filter(school => !this.selectedSchools.find(s => s.id === school.id));
    }

    loadExistingSISRecords(): void {
        this.service.getSisDetailsByParentAccountId(this.clientId).subscribe({
            next: (records) => {
                if (records && records.length > 0) {
                    this.isEditMode = true;
                    
                    // Store existing SIS detail IDs and data
                    records.forEach(record => {
                        this.existingSISRecords[record.accountId] = record.id;
                        
                        // Store original SIS School ID for comparison
                        this.originalSisSchoolIds[record.accountId] = record.sisSchoolId ?? null;
                        
                        // Add schools with non-null sisSchoolId to selected list
                        // Note: Schools with null sisSchoolId are not shown initially,
                        // but can be added by user and will remain visible even if emptied
                        if (record.sisSchoolId !== null && record.sisSchoolId !== undefined) {
                            const school = this.allSchools.find(s => s.id === record.accountId);
                            if (school && !this.selectedSchools.find(s => s.id === school.id)) {
                                this.selectedSchools.push(school);
                                // Set the existing SIS School ID
                                this.accountSisSchoolMapping[record.accountId] = record.sisSchoolId;
                            }
                        }
                    });
                }

                // If a specific school is being edited (navigated from list)
                if (this.targetAccountId) {
                    const targetRecord = records.find(r => r.accountId === this.targetAccountId);
                    if (targetRecord) {
                        this.isEditMode = true;
                        this.singleSisSchoolId = targetRecord.sisSchoolId ?? null;
                        this.targetSisDetailId = targetRecord.id;
                        this.sisDetail.apiDomain = targetRecord.apiDomain;
                        this.sisDetail.apiUsername = targetRecord.apiUsername;
                        this.sisDetail.apiPassword = targetRecord.apiPassword;
                        this.sisDetail.apiKey = targetRecord.apiKey || '';
                    } else {
                        // No existing record for this school; stay/create mode but still allow SIS ID entry
                        this.isEditMode = false;
                        // If there are existing records, try to map sisDetailId from accountId list
                        if (this.existingSISRecords[this.targetAccountId]) {
                            this.targetSisDetailId = this.existingSISRecords[this.targetAccountId];
                        }
                        // If there are existing records, use the first one to prefill API creds
                        if (records.length > 0) {
                            const firstRecord = records[0];
                            this.sisDetail.apiDomain = firstRecord.apiDomain;
                            this.sisDetail.apiUsername = firstRecord.apiUsername;
                            this.sisDetail.apiPassword = firstRecord.apiPassword;
                            this.sisDetail.apiKey = firstRecord.apiKey || '';
                        }
                    }
                }
            },
            error: (error) => {
                // If no records found, that's okay - we're in create mode
                console.log('No existing SIS records found, using create mode');
            }
        });
    }

    onSubmit(): void {
        // If launched from the list with a specific school, handle single-school save
        if (this.targetAccountId) {
            this.saveSingleSchoolSis();
            return;
        }

        if (this.isEditMode) {
            this.updateSISRecords();
        } else {
            this.createSISRecords();
        }
    }

    private saveSingleSchoolSis(): void {
        if (!this.targetAccountId) {
            this.message.error('No school selected for SIS update', '');
            return;
        }

        // Prefer PATCH if we know the sisDetailId (from query or existing records)
        const resolvedSisDetailId =
            this.targetSisDetailId || this.existingSISRecords[this.targetAccountId] || null;

        const sisIdValue =
            this.singleSisSchoolId === undefined || this.singleSisSchoolId === null || this.singleSisSchoolId === 0
                ? null
                : this.singleSisSchoolId;
        const apiKeyValue = this.sisDetail.apiKey && this.sisDetail.apiKey.trim() ? this.sisDetail.apiKey : null;

        // Update existing SIS record
        if (resolvedSisDetailId) {
            const updateData: SISDetailUpdate = {
                apiDomain: this.sisDetail.apiDomain,
                apiUsername: this.sisDetail.apiUsername,
                apiPassword: this.sisDetail.apiPassword,
                apiKey: apiKeyValue,
                sisSchoolId: sisIdValue,
            };

            this.loading = true;
            this.service.update(resolvedSisDetailId, updateData).subscribe({
                next: () => {
                    this.loading = false;
                    this.message.success('SIS Information updated successfully', '');
                    this.onCancel();
                },
                error: (error) => {
                    this.loading = false;
                    this.message.error('Failed to update SIS information', error.error?.message || '');
                },
            });
            return;
        }

        // Create new SIS record for this school
        const createData: SISDetailCreate & { accountId: number } = {
            parentAccountId: this.clientId,
            accountId: this.targetAccountId,
            sisId: sisIdValue,
            apiDomain: this.sisDetail.apiDomain,
            apiUsername: this.sisDetail.apiUsername,
            apiPassword: this.sisDetail.apiPassword,
            apiKey: apiKeyValue || undefined,
        };

        this.loading = true;
        this.service.create(createData).subscribe({
            next: () => {
                this.loading = false;
                this.message.success('SIS Information saved successfully', '');
                this.onCancel();
            },
            error: (error) => {
                this.loading = false;
                this.message.error('Failed to create SIS information', error.error?.message || '');
            },
        });
    }

    private setTargetSchoolName(): void {
        if (this.targetAccountId) {
            const school = this.allSchools.find(s => s.id === this.targetAccountId);
            this.targetSchoolName = school?.name || '';
        }
    }

    createSISRecords(): void {
        // Filter mapping to only include selected schools, ensure empty values are null
        const filteredMapping: { [accountId: number]: number | null } = {};
        this.selectedSchools.forEach(school => {
            const sisId = this.accountSisSchoolMapping[school.id];
            // Convert empty, undefined, or 0 to null
            filteredMapping[school.id] = sisId ? sisId : null;
        });
        
        this.loading = true;
        this.sisDetail.accountSisSchoolMapping = filteredMapping;
        // Convert empty API key to null
        if (!this.sisDetail.apiKey || this.sisDetail.apiKey.trim() === '') {
            this.sisDetail.apiKey = undefined;
        }
        
        this.service.create(this.sisDetail).subscribe({
            next: (result) => {
                this.message.success('SIS Information created and saved', '');
                this.loading = false;
                this.onCancel();
            },
            error: (error) => {
                this.message.error('Failed to create SIS information', error.error?.message || '');
                this.loading = false;
            },
        });
    }

    updateSISRecords(): void {
        this.loading = true;
        let updateCount = 0;
        let errorCount = 0;
        
        // Determine which schools need updating
        const schoolsToUpdate = new Set<number>();
        
        // Add modified schools
        this.modifiedSchools.forEach(schoolId => schoolsToUpdate.add(schoolId));
        
        // If API credentials changed, update all existing records
        if (this.apiCredentialsModified) {
            Object.keys(this.existingSISRecords).forEach(schoolId => {
                schoolsToUpdate.add(parseInt(schoolId, 10));
            });
        }
        
        // Add new schools (not in existingSISRecords)
        this.selectedSchools.forEach(school => {
            if (!this.existingSISRecords[school.id]) {
                schoolsToUpdate.add(school.id);
            }
        });
        
        const totalUpdates = schoolsToUpdate.size;

        if (totalUpdates === 0) {
            // Silently return without showing message if no changes to save
            // (changes may have already been saved via removeSisId)
            this.loading = false;
            return;
        }

        // Update each modified SIS record individually
        schoolsToUpdate.forEach((schoolId) => {
            const sisDetailId = this.existingSISRecords[schoolId];
            const school = this.allSchools.find(s => s.id === schoolId);
            const wasModified = this.modifiedSchools.has(schoolId);
            
            if (sisDetailId) {
                // Build update data with only changed fields
                const updateData: any = {};
                
                // Only include API credentials if they were modified
                if (this.apiCredentialsModified) {
                    updateData.apiDomain = this.sisDetail.apiDomain;
                    updateData.apiUsername = this.sisDetail.apiUsername;
                    updateData.apiPassword = this.sisDetail.apiPassword;
                    // Include API key (can be null if empty)
                    updateData.apiKey = this.sisDetail.apiKey && this.sisDetail.apiKey.trim() ? this.sisDetail.apiKey : null;
                }
                
                // Only include sisSchoolId if this specific school was modified
                if (wasModified) {
                    const sisId = this.accountSisSchoolMapping[schoolId];
                    updateData.sisSchoolId = sisId !== undefined ? (sisId || null) : null;
                }
                
                // Only send PATCH if there's something to update
                if (Object.keys(updateData).length > 0) {

                    this.service.update(sisDetailId, updateData).subscribe({
                        next: () => {
                            updateCount++;
                            if (updateCount + errorCount === totalUpdates) {
                                this.handleUpdateComplete(updateCount, errorCount);
                            }
                        },
                        error: (error) => {
                            errorCount++;
                            const schoolName = school?.name || `School ID ${schoolId}`;
                            console.error(`Failed to update SIS record for ${schoolName}:`, error);
                            if (updateCount + errorCount === totalUpdates) {
                                this.handleUpdateComplete(updateCount, errorCount);
                            }
                        }
                    });
                } else {
                    // No changes to update
                    updateCount++;
                    if (updateCount + errorCount === totalUpdates) {
                        this.handleUpdateComplete(updateCount, errorCount);
                    }
                }
            } else if (school) {
                // Create new record for newly added school (only if school exists and not cleared)
                const sisId = this.accountSisSchoolMapping[schoolId];
                if (sisId) {  // Only create if there's a valid SIS ID
                    const newMapping: { [accountId: number]: number | null } = {};
                    newMapping[schoolId] = sisId;
                    
                    const createData: SISDetailCreate = {
                        parentAccountId: this.clientId,
                        apiDomain: this.sisDetail.apiDomain,
                        apiUsername: this.sisDetail.apiUsername,
                        apiPassword: this.sisDetail.apiPassword,
                        apiKey: this.sisDetail.apiKey && this.sisDetail.apiKey.trim() ? this.sisDetail.apiKey : undefined,
                        accountSisSchoolMapping: newMapping
                    };

                    this.service.create(createData).subscribe({
                        next: () => {
                            updateCount++;
                            if (updateCount + errorCount === totalUpdates) {
                                this.handleUpdateComplete(updateCount, errorCount);
                            }
                        },
                        error: (error) => {
                            errorCount++;
                            console.error(`Failed to create SIS record for school ${school.name}:`, error);
                            if (updateCount + errorCount === totalUpdates) {
                                this.handleUpdateComplete(updateCount, errorCount);
                            }
                        }
                    });
                } else {
                    // No SIS ID and no existing record - skip
                    updateCount++;
                    if (updateCount + errorCount === totalUpdates) {
                        this.handleUpdateComplete(updateCount, errorCount);
                    }
                }
            } else {
                // School not found - skip
                updateCount++;
                if (updateCount + errorCount === totalUpdates) {
                    this.handleUpdateComplete(updateCount, errorCount);
                }
            }
        });
    }

    handleUpdateComplete(successCount: number, errorCount: number): void {
        this.loading = false;
        
        // Clean up tracking after update
        this.modifiedSchools.clear();
        this.apiCredentialsModified = false;
        
        // Don't clean up null values - keep them visible in the list
        // Only the explicit "clear and save" action (via onSisIdChange) removes entries
        
        if (errorCount === 0) {
            this.message.success('SIS Information updated successfully', '');
            this.onCancel();
        } else if (successCount > 0) {
            this.message.warning('SIS Information partially updated with some errors', '');
        } else {
            this.message.error('Failed to update SIS information', '');
        }
    }

    onCancel(): void {
        this.router.navigate(['..'], { relativeTo: this.activatedRoute });
    }
}



