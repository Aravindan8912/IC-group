import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzMessageService } from 'ng-zorro-antd/message';
import { SvaService, CreateSurveyDto, Survey } from './sva.service';
import { AuthService } from '../auth/auth.service';

@Component({
    selector: 'app-sva-create',
    templateUrl: './sva-create.component.html',
})
export class SvaCreateComponent implements OnInit {
    surveyForm: FormGroup;
    submitting = false;
    uploadingPhoto = false;
    isEditMode = false;
    surveyId: string | null = null;
    loading = false;
    selectedPhoto: File | null = null;
    photoPreviewUrl: string | null = null;
    existingPhoto: string | null = null;
    surveyStatus: string = 'PENDING';
    formattedEndDate: string = '';

    private atLeastOneOtherFieldValidator = (formGroup: FormGroup) => {
        // Backend requires customStartTime, but customEndTime is excluded/ignored
        // So we only exclude customEndTime from the "at least one other field" check
        const excludedFields = ['customEndTime'];
        const hasOtherField = Object.keys(formGroup.controls).some(key => {
            if (excludedFields.includes(key)) return false;
            const control = formGroup.get(key);
            const value = control?.value;
            return value !== null && value !== undefined && value !== '' && value !== 0;
        });
        return hasOtherField ? null : { atLeastOneOtherFieldRequired: true };
    };

    constructor(
        private fb: FormBuilder,
        private svaService: SvaService,
        private authService: AuthService,
        private message: NzMessageService,
        private router: Router,
        private route: ActivatedRoute
    ) {
        this.surveyForm = this.fb.group(
            {
                //sample comment
                schoolName: [{ value: '', disabled: true }],
                enrollment: [null],
                staff: [null],
                schoolAge: [null],
                numberOfSecurityPersonnel: [null],
                yearsOfPrincipal: [null],
                teamLeader: [''],
                teamMembers: [''],
                telephones: [[]],
                telephone: [''], // Keep for backward compatibility with backend
                schoolExtension: [''], // Keep for backward compatibility with backend
                schoolAddress1: [''],
                schoolAddress2: [''],
                schoolHours: [''],
                customStartTime: [null, Validators.required], // Required by backend
                customEndTime: [{ value: null, disabled: true }], // Disabled - set automatically based on survey submission
            },
            { validators: this.atLeastOneOtherFieldValidator }
        );
    }

    ngOnInit(): void {
        this.surveyId = this.route.snapshot.queryParamMap.get('id');
        this.isEditMode = this.route.snapshot.queryParamMap.get('mode') === 'edit';

        if (this.isEditMode && this.surveyId) {
            this.loadSurveyForEdit();
        } else {
            const currentAccount = this.authService.getCurrentAccountFromTree();
            if (currentAccount) {
                this.surveyForm.patchValue({
                    schoolName: currentAccount.name,
                });
            }
        }
    }

    getSurveyName(): string {
        const surveyTypeName = 'Combined Security & Vulnerability Assessment';
        return surveyTypeName;
    }

    loadSurveyForEdit(): void {
        if (!this.surveyId) return;

        this.loading = true;

        const userId = this.authService.getUserId()?.toString();
        if (!userId) {
            this.loading = false;
            this.message.error('User information is missing. Please log in again.');
            return;
        }

        this.svaService.getSurveyOverview(this.surveyId, userId).subscribe({
            next: response => {
                const survey = response.data.survey;
                this.surveyStatus = (survey.status || 'PENDING').toUpperCase();
                // Set telephones first (without triggering schoolExtension update)
                const telephonesValue = this.formatTelephonesForComponent(survey.telephone || '', '');
                
                // Set schoolExtension separately and explicitly to ensure it's not affected by telephones
                const schoolExtensionValue = survey.schoolExtension || '';
                
                // Patch values separately to ensure independence
                this.surveyForm.patchValue({
                    schoolName: survey.schoolName || '',
                    enrollment: survey.enrollment || null,
                    staff: survey.staff || null,
                    schoolAge: survey.schoolAge || null,
                    numberOfSecurityPersonnel: survey.numberOfSecurityPersonnel || null,
                    yearsOfPrincipal: survey.yearsOfPrincipal || null,
                    teamLeader: survey.teamLeader || '',
                    teamMembers: survey.teamMembers || '',
                    schoolAddress1: survey.schoolAddress1 || '',
                    schoolAddress2: survey.schoolAddress2 || '',
                    schoolHours: survey.schoolHours || '',
                    customStartTime: survey.customStartTime ? new Date(survey.customStartTime) : null,
                }, { emitEvent: false });
                
                // Format end date for display (read-only field)
                if (survey.customEndTime) {
                    const endDate = new Date(survey.customEndTime);
                    const month = String(endDate.getMonth() + 1).padStart(2, '0');
                    const day = String(endDate.getDate()).padStart(2, '0');
                    const year = endDate.getFullYear();
                    let hours = endDate.getHours();
                    const minutes = String(endDate.getMinutes()).padStart(2, '0');
                    const ampm = hours >= 12 ? 'PM' : 'AM';
                    hours = hours % 12;
                    hours = hours ? hours : 12; // the hour '0' should be '12'
                    const hoursStr = String(hours).padStart(2, '0');
                    this.formattedEndDate = `${month}/${day}/${year} ${hoursStr}:${minutes} ${ampm}`;
                } else {
                    this.formattedEndDate = '';
                }
                
                // Set telephones and schoolExtension separately to ensure complete independence
                this.surveyForm.patchValue({
                    telephones: telephonesValue,
                    telephone: survey.telephone || '', // Keep for backward compatibility
                }, { emitEvent: false });
                
                // Set schoolExtension last and explicitly to ensure it's never overwritten by telephones
                this.surveyForm.patchValue({
                    schoolExtension: schoolExtensionValue,
                }, { emitEvent: false });

                const photos = (survey as any).photos_url || (survey as any).photos || [];
                // Store only the first photo if multiple exist
                if (Array.isArray(photos) && photos.length > 0) {
                    this.existingPhoto = photos[0];
                } else if (typeof photos === 'string' && photos.trim()) {
                    this.existingPhoto = photos;
                } else {
                    this.existingPhoto = null;
                }

                this.loading = false;
            },
            error: error => {
                this.loading = false;
                this.message.error('Failed to load survey - Survey not found or unavailable');
            },
        });
    }

    onSubmit(): void {
        Object.keys(this.surveyForm.controls).forEach(key => {
            this.surveyForm.get(key)?.markAsTouched();
        });

        if (this.surveyForm.valid) {
            this.submitting = true;
            const formValue = this.surveyForm.getRawValue();
            const principalId = this.authService.getUserId()?.toString();
            const schoolId = this.authService.getAccountId()?.toString();

            if (!principalId || !schoolId) {
                this.message.error('User information is missing. Please log in again.');
                this.submitting = false;
                return;
            }

            const handleSuccess = (message: string) => {
                this.message.success(message);
                this.submitting = false;
                this.selectedPhoto = null;
                this.photoPreviewUrl = null;
                this.router.navigate(['../list'], { relativeTo: this.route });
            };

            const handleError = (error: any, defaultMessage: string) => {
                console.error('Error:', error);
                const errorMessage = error.error?.message || error.message || defaultMessage;
                this.message.error(errorMessage);
                this.submitting = false;
            };

            // Ensure customStartTime is properly formatted as ISO string
            const customStartTimeValue = formValue.customStartTime;
            let customStartTimeString: string | undefined;
            
            if (!customStartTimeValue) {
                this.message.error('Custom Start Time is required. Please select a start time.');
                this.submitting = false;
                return;
            }
            
            if (customStartTimeValue instanceof Date) {
                customStartTimeString = customStartTimeValue.toISOString();
            } else if (typeof customStartTimeValue === 'string') {
                customStartTimeString = customStartTimeValue;
            } else {
                // Try to convert to Date and then to ISO string
                const dateValue = new Date(customStartTimeValue);
                if (!isNaN(dateValue.getTime())) {
                    customStartTimeString = dateValue.toISOString();
                } else {
                    this.message.error('Invalid Custom Start Time format. Please select a valid date.');
                    this.submitting = false;
                    return;
                }
            }

            // Parse telephones array - combine all telephones into comma-separated string
            const telephonesArray = formValue.telephones || [];
            const parsedTelephones = this.parseTelephonesForBackend(telephonesArray);
            
            // Get schoolExtension value directly from form - NEVER from telephones
            // This ensures complete independence between telephone extensions and school extension
            const schoolExtensionValue = (formValue.schoolExtension || '').trim();
            
            // Create survey data, excluding telephones array and customEndTime from the spread
            // customEndTime is disabled and should not be sent - it's set automatically based on survey submission
            const { telephones, customEndTime, ...restFormValue } = formValue;
            
            const surveyData: CreateSurveyDto = {
                ...restFormValue,
                // Combine all telephones into a comma-separated string for the telephone field
                telephone: parsedTelephones.telephone,
                // IMPORTANT: schoolExtension is completely independent - use ONLY the form value
                // NEVER derive it from telephone extensions - they are separate fields
                schoolExtension: schoolExtensionValue,
                name: this.getSurveyName(),
                createdby: principalId,
                // Backend requires customStartTime - ensure it's always sent as ISO string
                customStartTime: customStartTimeString,
                // customEndTime is excluded - it's set automatically based on survey submission
            };

            const handleSurveyAction = (action: any, successMessage: string) => {
                action.subscribe({
                    next: () => handleSuccess(successMessage),
                    error: (error: any) => handleError(error, 'Failed to process survey. Please try again.')
                });
            };

            if (this.isEditMode && this.surveyId) {
                // For update: first delete existing photo if new one is selected, then update survey data, then upload new photo if present
                if (this.selectedPhoto && this.existingPhoto) {
                    // Delete existing photo first
                    this.svaService.deletePhotoFromSurvey(this.surveyId, this.existingPhoto).subscribe({
                        next: () => {
                            // Existing photo deleted, now update survey and upload new photo
                            this.updateSurveyAndUploadPhoto(surveyData, handleSuccess, handleError);
                        },
                        error: (deleteError) => {
                            // Continue even if delete fails (might not exist)
                            console.warn('Failed to delete existing photo, continuing with upload:', deleteError);
                            this.updateSurveyAndUploadPhoto(surveyData, handleSuccess, handleError);
                        }
                    });
                } else {
                    // No photo to replace, just update survey
                    this.updateSurveyAndUploadPhoto(surveyData, handleSuccess, handleError);
                }
            } else {
                // For create: first create survey, then upload photo if present
                this.svaService.createSurveyWithPrincipal(
                    schoolId,
                    principalId,
                    'survey-1',
                    surveyData
                ).subscribe({
                    next: (createResponse) => {
                        const createdSurvey = createResponse.data;
                        const surveyId = createdSurvey.id;

                        // If there is a photo, upload it after survey creation
                        if (this.selectedPhoto && surveyId) {
                            this.uploadingPhoto = true;
                            this.svaService.uploadPhotoToSurvey(surveyId, this.selectedPhoto).subscribe({
                                next: () => {
                                    this.uploadingPhoto = false;
                                    handleSuccess('Survey created successfully! Photo uploaded.');
                                },
                                error: (uploadError) => {
                                    this.uploadingPhoto = false;
                                    console.error('Photo upload error:', uploadError);
                                    this.message.warning('Survey created but photo upload failed.');
                                    handleSuccess('Survey created successfully (photo upload failed)');
                                }
                            });
                        } else {
                            // No photo to upload, just show success
                            handleSuccess('Survey created successfully!');
                        }
                    },
                    error: (error: any) => handleError(error, 'Failed to create survey. Please try again.')
                });
            }
        } else {
            if (this.surveyForm.get('customStartTime')?.hasError('required')) {
                this.message.error('Custom Start Time is required.');
            } else if (this.surveyForm.hasError('atLeastOneOtherFieldRequired')) {
                this.message.error('At least one field other than Custom End Time is required.');
            } else {
                this.message.warning('Please fill in all required fields.');
            }
        }
    }


    onPhotoSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        const files = input.files;
        
        if (!files || files.length === 0) return;

        // Only allow one photo
        const file = files[0];
        
        if (!file.type.startsWith('image/')) {
            this.message.warning('Only image files are allowed.');
            input.value = '';
            return;
        }

        // Replace existing selected photo with new one
        this.selectedPhoto = file;
        
        // Create preview
        const reader = new FileReader();
        reader.onload = (e: ProgressEvent<FileReader>) => {
            if (e.target?.result) {
                this.photoPreviewUrl = e.target.result as string;
            }
        };
        reader.readAsDataURL(file);
        
        this.message.success('Photo selected. You can remove it if needed before submitting.');
        input.value = '';
    }

    removeSelectedPhoto(): void {
        this.selectedPhoto = null;
        this.photoPreviewUrl = null;
    }

    private updateSurveyAndUploadPhoto(
        surveyData: CreateSurveyDto,
        handleSuccess: (message: string) => void,
        handleError: (error: any, defaultMessage: string) => void
    ): void {
        // Update survey data first
        this.svaService.updateSurvey(this.surveyId!, surveyData).subscribe({
            next: () => {
                // If there is a photo, upload it after survey update
                if (this.selectedPhoto) {
                    this.uploadingPhoto = true;
                    this.svaService.uploadPhotoToSurvey(this.surveyId!, this.selectedPhoto).subscribe({
                        next: (uploadResponse) => {
                            this.uploadingPhoto = false;
                            // Update existing photo reference from response
                            const uploadedPhoto = uploadResponse.data?.allPhotos?.[0] || uploadResponse.data?.photoUrl;
                            if (uploadedPhoto) {
                                this.existingPhoto = uploadedPhoto;
                            }
                            handleSuccess('Survey updated successfully! Photo uploaded.');
                        },
                        error: (uploadError) => {
                            this.uploadingPhoto = false;
                            console.error('Photo upload error:', uploadError);
                            this.message.warning('Survey updated but photo upload failed.');
                            handleSuccess('Survey updated successfully (photo upload failed)');
                        }
                    });
                } else {
                    // No photo to upload, just show success
                    handleSuccess('Survey updated successfully!');
                }
            },
            error: (error: any) => handleError(error, 'Failed to update survey. Please try again.')
        });
    }

    getPhotoUrl(photoKey: string | null | undefined): string {
        if (!photoKey || typeof photoKey !== 'string') {
            return '';
        }
        if (photoKey.startsWith('http://') || photoKey.startsWith('https://')) {
            return photoKey;
        }
        const baseUrl = 'https://icgroupcorp-test-files.s3.us-west-1.amazonaws.com/';
        return baseUrl + photoKey;
    }


    deleteExistingPhoto(): void {
        if (!this.surveyId || !this.existingPhoto) {
            return;
        }

        // Ensure existingPhoto is a string before passing to delete
        const photoUrl = typeof this.existingPhoto === 'string' ? this.existingPhoto : String(this.existingPhoto);
        
        this.svaService.deletePhotoFromSurvey(this.surveyId, photoUrl).subscribe({
            next: (response) => {
                // Update existingPhoto from response if available, otherwise set to null
                const survey = response.data;
                const photos = (survey as any)?.photos_url || (survey as any)?.photos || [];
                if (Array.isArray(photos) && photos.length > 0) {
                    this.existingPhoto = typeof photos[0] === 'string' ? photos[0] : null;
                } else if (typeof photos === 'string' && photos.trim()) {
                    this.existingPhoto = photos;
                } else {
                    this.existingPhoto = null;
                }
                this.message.success('Photo deleted successfully');
            },
            error: error => {
                this.message.error(`Failed to delete photo: ${error.error?.message || error.message}`);
            },
        });
    }

    hasPhoto(): boolean {
        return !!(this.existingPhoto || this.selectedPhoto);
    }

    getButtonText(): string {
        if (this.existingPhoto) {
            return 'Update Photo';
        }
        return 'Upload Photo';
    }

    onEndDateClick(): void {
        this.message.warning('You are not allowed to Edit the Survey End Date/Time. It is automatically set based on survey submission.');
    }

    /**
     * Format telephone and extension for the telephones component (array)
     * The component expects an array of strings in format: "phone Ext. extension" or just "phone"
     * Handles comma-separated telephone strings from the database
     */
    private formatTelephonesForComponent(telephone: string, extension: string): string[] {
        if (!telephone) {
            return [];
        }
        
        // Split by comma to handle multiple telephones stored as comma-separated string
        // Each telephone may have its own extension in format: "phone Ext. extension"
        const telephoneStrings = telephone.split(',').map(tel => tel.trim()).filter(tel => tel);
        
        if (telephoneStrings.length === 0) {
            return [];
        }
        
        // If we have multiple telephones, return them as-is (they may already have extensions)
        // If we only have one telephone and there's a separate extension parameter, combine them
        if (telephoneStrings.length === 1 && extension && extension.trim()) {
            // Check if the telephone already has an extension
            const tel = telephoneStrings[0];
            if (tel.includes(' Ext. ')) {
                // Already has extension, return as-is
                return [tel];
            } else {
                // Add the extension
                return [`${tel} Ext. ${extension.trim()}`];
            }
        }
        
        // Return array of telephones (may already include extensions)
        return telephoneStrings;
    }

    /**
     * Parse telephones array from component back to format for backend
     * The component returns an array of strings in format: "phone Ext. extension" or just "phone"
     * We extract phone numbers (without extensions) and combine them with commas
     * Note: Telephone extensions are kept with their respective phone numbers in the formatted string
     * School extension is a separate field and is NOT derived from telephone extensions
     */
    private parseTelephonesForBackend(telephonesArray: string[]): { telephone: string; extension: string } {
        if (!telephonesArray || telephonesArray.length === 0) {
            return { telephone: '', extension: '' };
        }

        // Extract phone numbers with their extensions and combine them with commas
        // Each telephone keeps its own extension in the format: "phone Ext. extension"
        const formattedTelephones = telephonesArray
            .filter(tel => tel && tel.trim())
            .map(tel => tel.trim());

        return {
            telephone: formattedTelephones.join(', '), // Combine all telephones (with extensions) with comma and space
            extension: '', // Not used - school extension is separate
        };
    }

    isSurveySubmitted(): boolean {
        if (!this.isEditMode) {
            return false; // For new surveys, don't show end time
        }
        const status = this.surveyStatus.toUpperCase();
        return status === 'COMPLETED';
    }
}
