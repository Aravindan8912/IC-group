import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SvaService, Survey } from './sva.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { AuthService } from '../auth/auth.service';
import { interval, Subscription, EMPTY } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { saveAs } from 'file-saver';

@Component({
    selector: 'app-sva-overview',
    templateUrl: './sva-overview.component.html',
})
export class SvaOverviewComponent implements OnInit, OnDestroy {
    survey: Survey | null = null;
    loading = false;
    surveyId: string = '';
    userId: string = '';
    sections: any[] = [];
    totalSections = 0;
    surveyStartDate: Date | null = null;
    surveyEndDate: string = '';
    surveyUpdatedBy: string = '';
    isEditing = true;
    saving = false;
    overallScore: any = null;
    loadingScores = false;
    autoRefreshSubscription: Subscription | null = null;
    surveyUpdatedAt: Date | null = null;
    userSurveyStatus: string = 'PENDING';
    selectedPhoto: File | null = null;
    photoPreviewUrl: string | null = null;
    uploadingPhoto = false;

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private svaService: SvaService,
        private message: NzMessageService,
        private authService: AuthService,
        private cdr: ChangeDetectorRef
    ) {}

    private getUserId(): string {
        const userId = this.authService.getUserId();
        return userId ? userId.toString() : '';
    }

    ngOnInit(): void {
        this.surveyId = this.route.snapshot.paramMap.get('id') || '';
        this.userId = this.getUserId();
        this.loadSurvey();
        // Auto-refresh will be started after loadSurvey completes (see loadSurvey method)
    }

    ngOnDestroy(): void {
        if (this.autoRefreshSubscription) {
            this.autoRefreshSubscription.unsubscribe();
        }
    }

    startAutoRefresh(): void {
        // Don't start if already running
        if (this.autoRefreshSubscription) {
            return;
        }

        // Only auto-refresh if survey is not completed (no need to keep polling completed surveys)
        const isCompleted = this.isSurveyCompleted();
        if (isCompleted) {
            return; // Don't start auto-refresh for completed surveys
        }

        // Use a longer interval (60 seconds) to significantly reduce API calls
        // Only refresh when page is visible (not in background tab)
        this.autoRefreshSubscription = interval(60000)
            .pipe(
                switchMap(() => {
                    // Check if page is visible before making the request
                    if (document.hidden) {
                        return EMPTY; // Return empty observable if page is hidden
                    }
                    // Stop if survey is completed
                    if (this.isSurveyCompleted()) {
                        if (this.autoRefreshSubscription) {
                            this.autoRefreshSubscription.unsubscribe();
                            this.autoRefreshSubscription = null;
                        }
                        return EMPTY;
                    }
                    return this.svaService.getSurveyDetailsWithScores(this.surveyId, this.userId);
                })
            )
            .subscribe({
                next: response => {
                    // Skip if response is empty (page was hidden)
                    if (!response) {
                        return;
                    }

                    // Only update if survey is still not completed
                    if (this.isSurveyCompleted()) {
                        // Stop auto-refresh if survey became completed
                        if (this.autoRefreshSubscription) {
                            this.autoRefreshSubscription.unsubscribe();
                            this.autoRefreshSubscription = null;
                        }
                        return;
                    }

                    if (response.data?.survey) {
                        this.survey = response.data.survey;
                        this.updateSurveyUpdatedAt(this.survey);
                        
                        // Update "Updated by" field from backend response
                        // Only show updatedByName if it exists, otherwise show empty field
                        if (this.survey.updatedByName) {
                            this.surveyUpdatedBy = this.survey.updatedByName;
                        } else {
                            this.surveyUpdatedBy = '';
                        }
                        
                        // Update user-specific status from API response
                        if (this.survey.status) {
                            this.userSurveyStatus = this.survey.status.toUpperCase();
                        }
                    }

                    if (response.data?.sectionScores) {
                        this.updateSectionsFromScores(response.data.sectionScores);
                    }

                    this.calculateOverallScoreFromSections();

                    this.cdr.detectChanges();
                },
                error: () => {
                    // Silently handle errors to avoid spam
                },
            });
    }

    loadSurvey(): void {
        if (!this.surveyId || this.surveyId === 'list' || this.surveyId === '') {
            this.message.error('Invalid survey ID provided. Please select a survey from the list.');
            setTimeout(() => {
                this.router.navigate(['../list'], { relativeTo: this.route });
            }, 2000);
            return;
        }

        this.loading = true;

        // Stop any existing auto-refresh before loading to prevent duplicate calls
        if (this.autoRefreshSubscription) {
            this.autoRefreshSubscription.unsubscribe();
            this.autoRefreshSubscription = null;
        }

        this.svaService.getSurveyDetailsWithScores(this.surveyId, this.userId).subscribe({
            next: response => {
                if (!response.data) {
                    this.message.error('No survey data received');
                    this.loading = false;
                    return;
                }

                this.survey = response.data.survey;
                this.updateSurveyUpdatedAt(this.survey);

                // Use the user-specific status directly from the API response
                // The backend now returns user-specific status in survey.status
                if (this.survey.status) {
                    this.userSurveyStatus = this.survey.status.toUpperCase();
                }

                if (this.survey.customStartTime) {
                    this.surveyStartDate = new Date(this.survey.customStartTime);
                }
                if (this.survey.customEndTime) {
                    // Format the date for display: MM/dd/yyyy hh:mm a
                    const endDate = new Date(this.survey.customEndTime);
                    const month = String(endDate.getMonth() + 1).padStart(2, '0');
                    const day = String(endDate.getDate()).padStart(2, '0');
                    const year = endDate.getFullYear();
                    let hours = endDate.getHours();
                    const minutes = String(endDate.getMinutes()).padStart(2, '0');
                    const ampm = hours >= 12 ? 'PM' : 'AM';
                    hours = hours % 12;
                    hours = hours ? hours : 12; // the hour '0' should be '12'
                    const hoursStr = String(hours).padStart(2, '0');
                    this.surveyEndDate = `${month}/${day}/${year} ${hoursStr}:${minutes} ${ampm}`;
                } else {
                    this.surveyEndDate = '';
                }

                // Update "Updated by" field from backend response
                // Only show updatedByName if it exists, otherwise show empty field
                if (this.survey.updatedByName) {
                    this.surveyUpdatedBy = this.survey.updatedByName;
                } else {
                    this.surveyUpdatedBy = '';
                }

                if (response.data.sectionScores && response.data.sectionScores.length > 0) {
                    this.processSectionScores(response.data.sectionScores);
                } else {
                    this.sections = [];
                    this.totalSections = 0;
                }

                this.calculateOverallScoreFromSections();

                this.loading = false;

                // Start auto-refresh after load completes (only if not already running)
                if (!this.autoRefreshSubscription) {
                    setTimeout(() => {
                        this.startAutoRefresh();
                    }, 2000); // Wait 2 seconds after load completes
                }
            },
            error: error => {
                this.message.error('Failed to load survey details');
                this.loading = false;
            },
        });
    }

    /**
     * Process section scores from the API response
     */
    processSectionScores(sectionScores: any[]): void {
        this.sections = sectionScores
            .map((score: any) => {
                const sectionName = score.sectionName || score.name || 'Unnamed Section';
                const sectionCatalogId = score.sectionCatalogId || score.id;

                return {
                    id: sectionCatalogId,
                    name: sectionName,
                    status: score.status || 'PENDING',
                    score: Number(score.score) || 0,
                    maxScore: Number(score.maxScore) || 0,
                    grade: score.grade || score.gradeLabel || null,
                    questions: score.totalQuestions || 0,
                    completed: score.answeredQuestions || 0,
                    section: score.section || score.order || 0,
                    sectionCatalogId: sectionCatalogId,
                    surveyId: this.surveyId,
                    createdDate: score.createdAt || null,
                    createdBy: score.createdBy || null,
                    percentage: score.percentage || 0,
                    pending: score.pending || false,
                };
            })
            .sort((a, b) => a.section - b.section);

        this.totalSections = this.sections.length;
    }

    /**
     * Update sections from score data (used in auto-refresh)
     */
    updateSectionsFromScores(sectionScores: any[]): void {
        sectionScores.forEach((scoreData: any) => {
            const section = this.sections.find(s => s.sectionCatalogId === (scoreData.sectionCatalogId || scoreData.id));
            if (section) {
                section.score = Number(scoreData.score) || 0;
                section.maxScore = Number(scoreData.maxScore) || 0;
                section.grade = scoreData.grade || scoreData.gradeLabel || null;
                section.status = scoreData.status || 'PENDING';
                section.completed = scoreData.answeredQuestions || 0;
                section.questions = scoreData.totalQuestions || 0;
                section.percentage = scoreData.percentage || 0;
            }
        });
    }

    /**
     * Calculate overall score from section scores
     */
    calculateOverallScoreFromSections(): void {
        if (!this.sections || this.sections.length === 0) {
            this.overallScore = null;
            // Use status from API response if available, otherwise default to PENDING
            this.userSurveyStatus = (this.survey?.status || 'PENDING').toUpperCase();
            return;
        }

        const totalScore = this.sections.reduce((sum, section) => sum + (section.score || 0), 0);
        const totalMaxScore = this.sections.reduce((sum, section) => sum + (section.maxScore || 0), 0);
        const totalQuestions = this.sections.reduce((sum, section) => sum + (section.questions || 0), 0);
        const answeredQuestions = this.sections.reduce((sum, section) => sum + (section.completed || 0), 0);
        const completedSections = this.sections.filter(s => s.status === 'COMPLETED').length;

        // Use the user-specific status directly from the API response
        // The backend now returns user-specific status in survey.status
        const overallStatus = (this.survey?.status || this.userSurveyStatus || 'PENDING').toUpperCase();

        const percentage = totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;

        let overallGrade = 'N/A';
        if (percentage >= 90) overallGrade = 'A';
        else if (percentage >= 80) overallGrade = 'B';
        else if (percentage >= 70) overallGrade = 'C';
        else if (percentage >= 60) overallGrade = 'D';
        else if (percentage > 0) overallGrade = 'F';

        this.overallScore = {
            totalScore,
            maxScore: totalMaxScore,
            percentage: Math.round(percentage * 100) / 100,
            overallGrade,
            status: overallStatus,
            totalSections: this.sections.length,
            completedSections,
            totalQuestions,
            answeredQuestions,
        };
        // Ensure userSurveyStatus matches the status from API
        this.userSurveyStatus = overallStatus;
    }

    getUserSurveyStatus(): string {
        // Use status from survey object if available (from API), otherwise use cached status
        const status = (this.survey?.status || this.userSurveyStatus || 'PENDING').toUpperCase();
        // Map backend status values to display values (COMPLETE is now standardized to COMPLETED)
        let displayStatus = status;
        if (status === 'COMPLETE') {
            displayStatus = 'COMPLETED';
        }
        // Replace underscores with spaces for display
        return displayStatus.replace(/_/g, ' ');
    }

    isSurveyCompleted(): boolean {
        const status = (this.survey?.status || this.userSurveyStatus || 'PENDING').toUpperCase();
        return status === 'COMPLETED';
    }

    getUserStatusStyles(): { [key: string]: string } {
        // Get the original status (before formatting) to match section badge colors
        const originalStatus = (this.survey?.status || this.userSurveyStatus || 'PENDING').toUpperCase();
        const status = originalStatus === 'COMPLETE' ? 'COMPLETED' : originalStatus;
        
        // Match section badge colors exactly
        if (status === 'COMPLETED') {
            return { 'background-color': '#d1fae5', color: '#047857' };
        }
        if (status === 'IN_PROGRESS') {
            return { 'background-color': '#fed7aa', color: '#c2410c' };
        }
        // Default for PENDING or any other status
        return { 'background-color': '#fef3c7', color: '#92400e' };
    }

    mapStatus(status: string): string {
        const statusMap: { [key: string]: string } = {
            COMPLETED: 'Completed',
            IN_PROGRESS: 'In Progress',
            PENDING: 'Not Started',
            NOT_STARTED: 'Not Started',
            INCOMPLETE: 'In Progress',
            DRAFT: 'Not Started',
        };
        return statusMap[status?.toUpperCase()] || status || 'Not Started';
    }


    getStatusColor(status: string): string {
        switch (status?.toUpperCase()) {
            case 'COMPLETED':
                return 'green';
            case 'IN_PROGRESS':
                return 'orange';
            case 'PENDING':
            case 'NOT_STARTED':
            case 'DRAFT':
                return 'yellow';
            default:
                return 'default';
        }
    }

    getGradeColor(grade: string): string {
        if (grade === 'N/A') return 'default';
        if (grade.startsWith('A')) return 'green';
        if (grade.startsWith('B')) return 'blue';
        if (grade.startsWith('C')) return 'orange';
        if (grade.startsWith('D')) return 'red';
        return 'red';
    }

    onEditSurvey(): void {
        this.router.navigate(['../create'], {
            relativeTo: this.route,
            queryParams: { id: this.surveyId, mode: 'edit' },
        });
    }

    onBackToList(): void {
        this.router.navigate(['../list'], { relativeTo: this.route });
    }

    onStartSurvey(): void {
        if (!this.surveyId || !this.userId) {
            this.message.error('Survey ID or User ID is missing');
            return;
        }

        // Check if survey is already complete - navigate without query params to prevent auto-scroll
        const surveyStatus = (this.survey?.status || '').toUpperCase();
        const isCompleted = surveyStatus === 'COMPLETED';

        if (isCompleted) {
            // For completed surveys, navigate without query params to prevent auto-scroll/highlight
            const parentRoute = this.route.parent || this.route;
            this.router.navigate(['survey', this.surveyId], {
                relativeTo: parentRoute,
            });
            return;
        }

        this.svaService.getUserAnswers(this.surveyId, this.userId).subscribe({
            next: answersResponse => {
                const answeredQuestions = new Set<string>();
                (answersResponse.data || []).forEach((answer: any) => {
                    // Only include questions that have non-empty answers
                    // Empty strings are considered unanswered for input questions
                    if (answer.questionId && answer.answer !== null && answer.answer !== undefined && String(answer.answer).trim() !== '') {
                        answeredQuestions.add(String(answer.questionId));
                    }
                });

                // Find first incomplete section with unanswered question
                this.findFirstIncompleteSectionWithQuestion(answeredQuestions).then(targetSection => {
                    if (targetSection) {
                        const parentRoute = this.route.parent || this.route;
                        this.router.navigate(['survey', this.surveyId], {
                            relativeTo: parentRoute,
                            queryParams: {
                                sectionId: targetSection.sectionCatalogId,
                                questionId: targetSection.questionId || undefined,
                            },
                        });
                    } else {
                        const sortedSections = [...this.sections].sort((a, b) => a.section - b.section);
                        const firstSection = sortedSections[0];

                        if (firstSection) {
                            const parentRoute = this.route.parent || this.route;
                            this.router.navigate(['survey', this.surveyId], {
                                relativeTo: parentRoute,
                                queryParams: {
                                    sectionId: firstSection.sectionCatalogId || firstSection.id,
                                },
                            });
                        } else {
                            const parentRoute = this.route.parent || this.route;
                            this.router.navigate(['survey', this.surveyId], {
                                relativeTo: parentRoute,
                            });
                        }
                    }
                });
            },
            error: () => {
                const sortedSections = [...this.sections].sort((a, b) => a.section - b.section);
                const firstSection = sortedSections[0];

                if (firstSection) {
                    const parentRoute = this.route.parent || this.route;
                    this.router.navigate(['survey', this.surveyId], {
                        relativeTo: parentRoute,
                        queryParams: {
                            sectionId: firstSection.sectionCatalogId || firstSection.id,
                        },
                    });
                } else {
                    const parentRoute = this.route.parent || this.route;
                    this.router.navigate(['survey', this.surveyId], {
                        relativeTo: parentRoute,
                    });
                }
            },
        });
    }

    private async findFirstIncompleteSectionWithQuestion(answeredQuestions: Set<string>): Promise<{ sectionCatalogId: string; questionId: string } | null> {
        const sortedSections = [...this.sections].sort((a, b) => {
            if (a.section !== b.section) {
                return a.section - b.section;
            }
            return (a.order || 0) - (b.order || 0);
        });

        // Check all sections (including completed ones) for unanswered questions
        for (const section of sortedSections) {
            try {
                const questionsResponse = await this.svaService.getSectionQuestions(section.sectionCatalogId || section.id, this.surveyId).toPromise();
                const allQuestions = questionsResponse?.data || [];

                // Flatten questions including sub-questions
                const flatQuestions: any[] = [];
                allQuestions.forEach((q: any) => {
                    flatQuestions.push(q);
                    if (q.subQuestionsData && Array.isArray(q.subQuestionsData)) {
                        q.subQuestionsData.forEach((sub: any) => {
                            flatQuestions.push(sub);
                        });
                    }
                });

                // Find first unanswered question
                for (const question of flatQuestions) {
                    const questionId = String(question.id);
                    // Check if question is unanswered - for input questions, check if answer exists and is not empty
                    const hasAnswer = answeredQuestions.has(questionId);
                    if (!hasAnswer) {
                        return {
                            sectionCatalogId: section.sectionCatalogId || section.id,
                            questionId: questionId,
                        };
                    }
                }
            } catch (error) {
                console.warn(`Failed to load questions for section ${section.sectionCatalogId || section.id}:`, error);
                // Continue to next section if this one fails
            }
        }

        return null;
    }

    private findFirstIncompleteSection(answeredQuestions: Set<string>): { sectionCatalogId: string; questionId: string } | null {
        const sortedSections = [...this.sections].sort((a, b) => {
            if (a.section !== b.section) {
                return a.section - b.section;
            }
            return (a.order || 0) - (b.order || 0);
        });

        const inProgressSections = sortedSections.filter(section => {
            if (section.status === 'COMPLETED') {
                return false;
            }
            return section.status === 'IN_PROGRESS' || section.status === 'INCOMPLETE';
        });

        if (inProgressSections.length > 0) {
            const firstInProgress = inProgressSections[0];
            return {
                sectionCatalogId: firstInProgress.sectionCatalogId || firstInProgress.id,
                questionId: '',
            };
        }

        const pendingSections = sortedSections.filter(section => {
            if (section.status === 'COMPLETED') {
                return false;
            }
            return (
                section.status === 'PENDING' ||
                section.status === 'NOT_STARTED' ||
                !section.status ||
                section.completed === 0 ||
                section.completed === undefined
            );
        });

        if (pendingSections.length > 0) {
            const firstPending = pendingSections[0];
            return {
                sectionCatalogId: firstPending.sectionCatalogId || firstPending.id,
                questionId: '',
            };
        }

        for (const section of sortedSections) {
            if (section.status === 'COMPLETED') {
                continue;
            }

            return {
                sectionCatalogId: section.sectionCatalogId || section.id,
                questionId: '',
            };
        }

        return null;
    }

    calculatePercentage(score: number, maxScore: number): number {
        if (!maxScore || maxScore === 0) return 0;
        return Math.round((score / maxScore) * 100);
    }

    onClose(): void {
        this.router.navigate(['../list'], { relativeTo: this.route });
    }

    onEndDateClick(): void {
        this.message.warning('You are not allowed to Edit the Survey End Date/Time. It is automatically set based on survey submission.');
    }

    onSaveSurveyDetails(): void {
        if (!this.surveyId) {
            this.message.error('Survey ID is missing');
            return;
        }

        this.saving = true;
        const updateData: any = {};

        if (this.surveyStartDate) {
            updateData.customStartTime = this.surveyStartDate.toISOString();
        }
        // End date/time is not editable - it's set automatically based on survey submission
        // Removed end date update logic as it should not be manually editable

        this.svaService.updateSurvey(this.surveyId, updateData).subscribe({
            next: response => {
                this.message.success('Survey details updated successfully');
                this.survey = response.data;
                this.saving = false;
                this.updateSurveyUpdatedAt(this.survey);

                // Update "Updated by" field from backend response
                // Only show updatedByName if it exists, otherwise show empty field
                if (response.data.updatedByName) {
                    this.surveyUpdatedBy = response.data.updatedByName;
                } else {
                    this.surveyUpdatedBy = '';
                }
            },
            error: error => {
                this.message.error('Failed to update survey details');
                this.saving = false;
            },
        });
    }

    private updateSurveyUpdatedAt(survey: Survey | null): void {
        if (!survey) {
            this.surveyUpdatedAt = null;
            return;
        }

        const timestamp =
            survey.updatedDate ||
            (survey as any).updatedAt ||
            (survey as any).updatedOn ||
            (survey as any).updated_at ||
            survey.createdDate;

        this.surveyUpdatedAt = timestamp ? new Date(timestamp) : null;
    }

    onEditSchoolInfo(): void {
        this.router
            .navigate(['../../create'], {
                relativeTo: this.route,
                queryParams: { id: this.surveyId, mode: 'edit' },
            })
            .catch(() => {});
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

    getSurveyPhotos(): string[] {
        if (!this.survey) return [];

        const photos = (this.survey as any).photos_url || (this.survey as any).photos || (this.survey as any).photosUrl || [];
        return Array.isArray(photos) ? photos : [];
    }

    getExistingPhoto(): string | null {
        const photos = this.getSurveyPhotos();
        return photos.length > 0 ? photos[0] : null;
    }

    onPhotoSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        const files = input.files;
        
        if (!files || files.length === 0) return;

        const file = files[0];
        
        if (!file.type.startsWith('image/')) {
            this.message.warning('Only image files are allowed.');
            input.value = '';
            return;
        }

        this.selectedPhoto = file;
        
        const reader = new FileReader();
        reader.onload = (e: ProgressEvent<FileReader>) => {
            if (e.target?.result) {
                this.photoPreviewUrl = e.target.result as string;
            }
        };
        reader.readAsDataURL(file);
        
        this.message.success('Photo selected. Click "Update Photo" to upload.');
        input.value = '';
    }

    removeSelectedPhoto(): void {
        this.selectedPhoto = null;
        this.photoPreviewUrl = null;
    }

    uploadPhoto(): void {
        if (!this.surveyId || !this.selectedPhoto) {
            return;
        }

        const existingPhoto = this.getExistingPhoto();

        // If there's an existing photo, delete it first (same as survey creation page)
        if (existingPhoto) {
            // Ensure existingPhoto is a string before passing to delete
            const photoUrl = typeof existingPhoto === 'string' ? existingPhoto : String(existingPhoto);
            
            this.uploadingPhoto = true;
            this.svaService.deletePhotoFromSurvey(this.surveyId, photoUrl).subscribe({
                next: () => {
                    // Existing photo deleted, now upload new one
                    this.uploadNewPhoto();
                },
                error: (deleteError) => {
                    // Continue even if delete fails (might not exist)
                    console.warn('Failed to delete existing photo, continuing with upload:', deleteError);
                    this.uploadNewPhoto();
                }
            });
        } else {
            // No existing photo, just upload
            this.uploadingPhoto = true;
            this.uploadNewPhoto();
        }
    }

    private uploadNewPhoto(): void {
        if (!this.surveyId || !this.selectedPhoto) {
            this.uploadingPhoto = false;
            return;
        }

        this.svaService.uploadPhotoToSurvey(this.surveyId, this.selectedPhoto).subscribe({
            next: (uploadResponse) => {
                this.uploadingPhoto = false;
                this.selectedPhoto = null;
                this.photoPreviewUrl = null;
                
                // Update existing photo reference from response (same as survey creation page)
                const uploadedPhoto = uploadResponse.data?.allPhotos?.[0] || uploadResponse.data?.photoUrl;
                if (uploadedPhoto) {
                    // Update the survey object directly to reflect the new photo
                    if (this.survey) {
                        (this.survey as any).photos_url = [uploadedPhoto];
                        (this.survey as any).photos = [uploadedPhoto];
                    }
                }
                
                // Reload survey to get updated photo
                this.loadSurvey();
                this.message.success('Photo updated successfully!');
            },
            error: (uploadError) => {
                this.uploadingPhoto = false;
                console.error('Photo upload error:', uploadError);
                this.message.error(`Failed to upload photo: ${uploadError.error?.message || uploadError.message || 'Unknown error'}`);
            }
        });
    }

    deleteExistingPhoto(): void {
        if (!this.surveyId) {
            return;
        }

        const existingPhoto = this.getExistingPhoto();
        if (!existingPhoto) {
            return;
        }

        const photoUrl = typeof existingPhoto === 'string' ? existingPhoto : String(existingPhoto);
        
        this.svaService.deletePhotoFromSurvey(this.surveyId, photoUrl).subscribe({
            next: (response) => {
                // Reload survey to get updated photo list
                this.loadSurvey();
                this.message.success('Photo deleted successfully');
            },
            error: error => {
                this.message.error(`Failed to delete photo: ${error.error?.message || error.message}`);
            },
        });
    }

    getButtonText(): string {
        if (this.getExistingPhoto()) {
            return 'Update Photo';
        }
        return 'Upload Photo';
    }

    onDownloadReport(): void {
        if (!this.surveyId) {
            this.message.error('Survey ID is missing');
            return;
        }

        const loadingMessage = this.message.loading('Downloading report...', { nzDuration: 0 });

        this.svaService.downloadReport(this.surveyId).subscribe({
            next: (blob: Blob) => {
                const schoolName = this.survey?.schoolName || 'School';
                const date = new Date().toISOString().split('T')[0];
                const filename = `SVA_Report_${schoolName.replace(/\s+/g, '_')}_${date}.docx`;

                saveAs(blob, filename);
                this.message.remove(loadingMessage.messageId);
                this.message.success('Report downloaded successfully!');
            },
            error: (error: any) => {
                this.message.remove(loadingMessage.messageId);
                this.message.error('Failed to download report: ' + (error?.message || 'Unknown error'));
            }
        });
    }
}
