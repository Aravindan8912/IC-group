import { Component, OnInit, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { SvaService } from './sva.service';
import { NzMessageService } from 'ng-zorro-antd/message';
import { AuthService } from '../auth/auth.service';

export interface DescriptionPhoto {
    id: number;
    photoUrl: string;
    description: string | null;
}

export interface SelectedPhoto {
    file: File;
    description: string;
}

export interface Question {
    id: string;
    name: string;
    type: string;
    required: boolean;
    order: number;
    subsection: string;
    optionLabel: { [key: string]: string };
    optionValue: { [key: string]: number };
    recommendationLabel: { [key: string]: string };
    sectionCatalogId?: string;
    surveyCatalogId?: string;
    answerId?: string | number; 
    answer?: any;
    originalAnswer?: any;
    answerValue?: number;
    comment?: string;
    originalComment?: string;
    photos?: string[]; // Legacy - kept for backward compatibility
    descriptionPhotos?: DescriptionPhoto[]; // New structure from backend
    photoDescriptions?: { [photoUrl: string]: string }; // Store descriptions for each photo (legacy)
    selectedPhotos?: SelectedPhoto[]; 
    hasSavedAnswer?: boolean;
    showCommentInput?: boolean; 
    showPhotoUpload?: boolean; 
    parentQuestionId?: string;
    subQuestions?: Question[];
    uploadingPhotos?: boolean; // Loading state for photo uploads
    photoValidationErrors?: { [index: number]: string }; // Validation errors for photo descriptions (for selected photos)
    savedPhotoValidationErrors?: { [photoUrl: string]: string }; // Validation errors for saved photo descriptions
    originalPhotoDescriptions?: { [photoUrl: string]: string }; // Store original descriptions when modal opens (for cancel restore)
}

export interface Section {
    id: string;
    name: string;
    section: number;
    order: number;
    questions: Question[];
    allQuestions: Question[];
    completed: number;
    total: number;
    score: number;
    maxScore: number;
    status?: string;
    grade?: string;
}

@Component({
    selector: 'app-sva-survey',
    templateUrl: './sva-survey.component.html',
})
export class SvaSurveyComponent implements OnInit, OnDestroy {
    // Frontend photo limit - maximum number of photos allowed per question
    private readonly MAX_PHOTOS_PER_QUESTION = 10;
    
    surveyId: string = '';
    survey: any = null;
    isSurveySubmitted = false;
    sections: Section[] = [];
    // Tab highlight index (updates instantly on click)
    tabSelectedIndex = 0;
    // Rendered section index (can be delayed to show loading state before heavy DOM updates)
    currentSectionIndex = 0;
    loading = false;
    sectionLoading = false; // Loading state when switching sections
    saving = false;
    autoSaving = false; // Separate state for autosave (doesn't block UI)
    userId: string = '';
    sectionScores: any[] = [];
    overallScore: any = null;
    loadingScores = false; 
    targetSectionId: string | null = null; 
    targetQuestionId: string = '';
    skipAutoScrollAfterReload = false;
    private suppressNextSectionScrollToTop = false;
    private scrollSequenceId = 0;
    private autoSaveTimer: any = null;
    private autoSaveDelay = 500; // 500ms delay for auto-save (below 1 second, waits for user to pause before saving)
    private commentAutoSaveTimer: any = null;
    private commentAutoSaveDelay = 2000; // 1 second delay for comment auto-save (waits for user to stop typing)
    private photoPreviewUrlCache: WeakMap<File, string> = new WeakMap(); // Cache blob URLs to prevent ExpressionChangedAfterItHasBeenCheckedError 

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private svaService: SvaService,
        private message: NzMessageService,
        private authService: AuthService,
        private cdr: ChangeDetectorRef
    ) {}

    trackBySectionIndex(index: number): number {
        return index;
    }

    trackByQuestionId(_index: number, question: Question): string {
        return String(question.id);
    }

    trackByOptionKey(_index: number, option: { key: string; label: string }): string {
        return option.key;
    }

    trackByDescriptionPhotoId(_index: number, photo: DescriptionPhoto): number {
        return photo.id;
    }

    trackByString(_index: number, value: string): string {
        return value;
    }

    private getUserId(): string {
    
        const userId = this.authService.getUserId();
        return userId ? userId.toString() : '';
    }

   
    getOptionLabel(optionKey: string): string {
        const optionKeyLower = optionKey?.toLowerCase().trim();
        const labelMap: { [key: string]: string } = {
            yes: 'Yes',
            no: 'No',
            'n/a': 'N/A',
            na: 'N/A',
            'not applicable': 'N/A',
            notapplicable: 'N/A',
        };

        return labelMap[optionKeyLower] || optionKey;
    }

    getOptionsForDisplay(question: Question): Array<{ key: string; label: string }> {
        if (!question.optionLabel || typeof question.optionLabel !== 'object') {
            return [];
        }

        return Object.keys(question.optionLabel).map(key => ({
            key: key,
            label: this.getOptionLabel(key),
        }));
    }

    ngOnInit(): void {
        this.surveyId = this.route.snapshot.paramMap.get('id') || '';
        this.userId = this.getUserId();

        const sectionId = this.route.snapshot.queryParamMap.get('sectionId');
        const questionId = this.route.snapshot.queryParamMap.get('questionId');

        if (sectionId) {
            this.targetSectionId = sectionId;
            this.targetQuestionId = questionId || '';
        }

        this.loadSurveyData();
    }

    loadSurveyData(): void {
        if (!this.surveyId) {
            this.message.error('Invalid survey ID');
            this.router.navigate(['../list'], { relativeTo: this.route });
            return;
        }

        this.loading = true;
        // Use getSurveyDetailsWithScores to get user-specific status
        // This ensures we only mark as submitted if this specific user has submitted
        this.svaService.getSurveyDetailsWithScores(this.surveyId, this.userId).subscribe({
            next: response => {
                this.survey = response.data.survey;
                const surveyStatus = (this.survey?.status || '').toUpperCase();
                this.isSurveySubmitted = surveyStatus === 'COMPLETED';
                this.loadSectionsAndQuestions();
            },
            error: error => {
                // Fallback to getSurveyById if overview endpoint fails
                this.svaService.getSurveyById(this.surveyId).subscribe({
                    next: response => {
                        this.survey = response.data;
                        const surveyStatus = (this.survey?.status || '').toUpperCase();
                        // Only mark as submitted if status is COMPLETED (not IN_PROGRESS)
                        this.isSurveySubmitted = surveyStatus === 'COMPLETED';
                        this.loadSectionsAndQuestions();
                    },
                    error: err => {
                        this.message.error('Failed to load survey');
                        this.loading = false;
                    },
                });
            },
        });
    }

    loadSectionsAndQuestions(): void {
        this.svaService.getSectionsBySurvey(this.surveyId, this.userId).subscribe({
            next: sectionsResponse => {
                const sectionsData = sectionsResponse.data || [];

                if (sectionsData.length === 0) {
                    this.message.warning('No survey sections found');
                    this.loading = false;
                    return;
                }
                this.svaService.getUserAnswers(this.surveyId, this.userId).subscribe({
                    next: answersResponse => {
                        const existingAnswers = answersResponse.data || [];

                        const answersMap = new Map();
                        existingAnswers.forEach((ans: any) => {
                            // Convert questionId to string for consistent mapping (backend may return number or string)
                            const questionIdKey = String(ans.questionId);
                            answersMap.set(questionIdKey, ans);
                        });

                        const sectionPromises = sectionsData.map((section: any) => {
                            return this.svaService
                                .getSectionQuestions(section.id, this.surveyId)
                                .toPromise()
                                .then((questionsResponse: any) => {
                                    const allQuestions = questionsResponse?.data || [];

                                    const subQuestionIds = new Set<string>();
                                    allQuestions.forEach((q: any) => {
                                        if (q.subQuestionsData && Array.isArray(q.subQuestionsData)) {
                                            q.subQuestionsData.forEach((sub: any) => {
                                                if (sub.id) {
                                                    subQuestionIds.add(String(sub.id));
                                                }
                                            });
                                        }
                                    });

                                    const mainQuestions = allQuestions.filter((q: any) => !subQuestionIds.has(String(q.id)));

                                    const dbScore = Number(section.score) || 0;
                                    const mappedQuestions = this.sortQuestionsByOrder(
                                        mainQuestions.map((q: any) => this.mapQuestion(q, answersMap, undefined, allQuestions))
                                    );
                                    const flatQuestions = this.flattenQuestions(mappedQuestions);
                                    // Filter out sub-questions for maxScore calculation only
                                    const mainQuestionsForScore = flatQuestions.filter((q: any) => !q.parentQuestionId);
                                    const dbMaxScore = Number(section.maxScore) || this.calculateMaxScore(mainQuestionsForScore);

                                    // Count all answered questions (including sub-questions) for progress tracking
                                    const answeredCount = flatQuestions.filter(
                                        (q: any) => q.answer !== null && q.answer !== undefined && q.answer !== ''
                                    ).length;

                                    return {
                                        id: section.id,
                                        name: section.name,
                                        section: section.section,
                                        order: section.section,
                                        status: section.status ? section.status.toUpperCase().trim() : 'PENDING',
                                        grade: undefined,
                                        questions: mappedQuestions,
                                        allQuestions: flatQuestions,
                                        completed: answeredCount,
                                        total: flatQuestions.length,
                                        score: dbScore,
                                        maxScore: dbMaxScore,
                                    };
                                });
                        });

                        Promise.all(sectionPromises)
                            .then(sections => {
                                this.sections = sections.sort((a, b) => a.order - b.order);

                                this.sections.forEach(section => {
                                    this.calculateSectionScoreLocal(section);
                                });

                                if (this.targetSectionId) {
                                    this.navigateToTargetSection();
                                } else {
                                    this.tabSelectedIndex = 0;
                                    this.currentSectionIndex = 0;
                                }

                                this.loadSectionScores();

                                this.loading = false;
                            })
                            .catch(error => {
                                this.message.error('Failed to load survey questions');
                                this.loading = false;
                            });
                    },
                    error: error => {
                        this.message.warning('Could not load existing answers');

                        const sectionPromises = sectionsData.map((section: any) => {
                            return this.svaService
                                .getSectionQuestions(section.id)
                                .toPromise()
                                .then((questionsResponse: any) => {
                                    const allQuestions = questionsResponse?.data || [];

                                    const subQuestionIds = new Set<string>();
                                    allQuestions.forEach((q: any) => {
                                        if (q.subQuestionsData && Array.isArray(q.subQuestionsData)) {
                                            q.subQuestionsData.forEach((sub: any) => {
                                                if (sub.id) {
                                                    subQuestionIds.add(String(sub.id));
                                                }
                                            });
                                        }
                                    });

                                    const mainQuestions = allQuestions.filter((q: any) => !subQuestionIds.has(String(q.id)));

                                    const dbScore = Number(section.score) || 0;
                                    const mappedQuestions = this.sortQuestionsByOrder(
                                        mainQuestions.map((q: any) => this.mapQuestion(q, undefined, undefined, allQuestions))
                                    );
                                    const flatQuestions = this.flattenQuestions(mappedQuestions);
                                    // Filter out sub-questions for maxScore calculation only
                                    const mainQuestionsForScore = flatQuestions.filter((q: any) => !q.parentQuestionId);
                                    const dbMaxScore = Number(section.maxScore) || this.calculateMaxScore(mainQuestionsForScore);

                                    return {
                                        id: section.id,
                                        name: section.name,
                                        section: section.section,
                                        order: section.section,
                                        status: section.status ? section.status.toUpperCase().trim() : 'PENDING',
                                        grade: undefined,
                                        questions: mappedQuestions,
                                        allQuestions: flatQuestions,
                                        completed: 0,
                                        total: flatQuestions.length,
                                        score: dbScore,
                                        maxScore: dbMaxScore,
                                    };
                                });
                        });

                        Promise.all(sectionPromises).then(sections => {
                            this.sections = sections.sort((a, b) => a.order - b.order);

                            this.sections.forEach(section => {
                                this.calculateSectionScoreLocal(section);
                            });

                            if (this.targetSectionId) {
                                this.navigateToTargetSection();
                            } else {
                                this.tabSelectedIndex = 0;
                                this.currentSectionIndex = 0;
                            }

                            this.loadSectionScores();

                            this.loading = false;
                        });
                    },
                });
            },
            error: error => {
                this.message.error('Failed to load survey sections: ' + (error.message || error));
                this.loading = false;
            },
        });
    }

    calculateMaxScore(questions: any[]): number {
        return questions.reduce((total, question) => {
            const optionValues = question.optionValue || {};
            const maxValue = Math.max(...Object.values(optionValues).map(v => Number(v) || 0));
            return total + maxValue;
        }, 0);
    }

    private mapQuestion(rawQuestion: any, answersMap?: Map<any, any>, parentQuestionId?: string, allQuestions?: any[]): Question {
        // Convert question id to string for consistent mapping
        const questionIdKey = String(rawQuestion.id);
        const existingAnswerObj = answersMap?.get(questionIdKey);
        const hasExistingAnswer =
            existingAnswerObj &&
            existingAnswerObj.answer !== null &&
            existingAnswerObj.answer !== undefined &&
            existingAnswerObj.answer !== '';

        const optionValues = rawQuestion.optionValue || {};
        const answer = hasExistingAnswer ? existingAnswerObj.answer : rawQuestion.answer || null;
        
        // Calculate answerValue if not already set or needs recalculation
        // Each question (main or subquestion) uses its OWN optionValue
        let answerValue = existingAnswerObj?.answerValue;
        if (answerValue === null || answerValue === undefined) {
            if (answer === null) {
                answerValue = 0;
            } else if (optionValues && Object.prototype.hasOwnProperty.call(optionValues, answer)) {
                // Answer matches a key in optionValue (e.g., "yes", "no", "n/a")
                answerValue = Number(optionValues[answer]) || 0;
            } else if (rawQuestion.type === 'text' || rawQuestion.type === 'textarea') {
                // For text/textarea questions with optionValue, use "yes" value or max value when text is entered
                // This ensures subquestions use their own optionValue, not the parent's
                if (optionValues && Object.keys(optionValues).length > 0) {
                    const yesValue = optionValues['yes'] !== undefined ? Number(optionValues['yes']) : undefined;
                    const maxValue = Math.max(...Object.values(optionValues).map(v => Number(v) || 0));
                    answerValue = yesValue !== undefined ? yesValue : maxValue;
                } else {
                    // Try to parse as number
                    const numericAnswer = Number(answer);
                    answerValue = !isNaN(numericAnswer) ? numericAnswer : 0;
                }
            } else {
                answerValue = 0;
            }
        }

        const question: Question = {
            id: rawQuestion.id,
            name: rawQuestion.name,
            type: rawQuestion.type,
            required: rawQuestion.required,
            order: rawQuestion.order,
            subsection: rawQuestion.subsection,
            optionLabel: rawQuestion.optionLabel || {},
            optionValue: optionValues,
            recommendationLabel: rawQuestion.recommendationLabel || {},
            sectionCatalogId: rawQuestion.sectionCatalogId,
            surveyCatalogId: rawQuestion.surveyCatalogId,
            answerId: existingAnswerObj?.id,
            answer: answer,
            originalAnswer: hasExistingAnswer ? existingAnswerObj.answer : rawQuestion.answer || null,
            answerValue: answerValue,
            comment: existingAnswerObj?.comment || null,
            originalComment: existingAnswerObj?.comment || undefined,
            // Handle descriptionPhotos from backend (new structure)
            descriptionPhotos: existingAnswerObj?.descriptionPhotos || [],
            // Legacy photos array - populate from descriptionPhotos if photos is empty
            photos: (() => {
                // If photos array exists and has items, use it
                if (existingAnswerObj?.photos && Array.isArray(existingAnswerObj.photos) && existingAnswerObj.photos.length > 0) {
                    return existingAnswerObj.photos;
                }
                // Otherwise, extract photoUrls from descriptionPhotos
                if (existingAnswerObj?.descriptionPhotos && Array.isArray(existingAnswerObj.descriptionPhotos)) {
                    return existingAnswerObj.descriptionPhotos.map((dp: DescriptionPhoto) => dp.photoUrl);
                }
                return [];
            })(),
            // Convert descriptionPhotos array to photoDescriptions object for backward compatibility
            photoDescriptions: (() => {
                const descriptions: { [photoUrl: string]: string } = {};
                // Extract descriptions from descriptionPhotos array
                if (existingAnswerObj?.descriptionPhotos && Array.isArray(existingAnswerObj.descriptionPhotos)) {
                    existingAnswerObj.descriptionPhotos.forEach((dp: DescriptionPhoto) => {
                        if (dp.photoUrl && dp.description) {
                            descriptions[dp.photoUrl] = dp.description;
                        }
                    });
                }
                // Also support legacy photoDescriptions if it exists
                if (existingAnswerObj?.photoDescriptions) {
                    Object.assign(descriptions, existingAnswerObj.photoDescriptions);
                }
                return Object.keys(descriptions).length > 0 ? descriptions : undefined;
            })(),
            selectedPhotos: [],
            hasSavedAnswer: hasExistingAnswer,
            showCommentInput: false,
            showPhotoUpload: false,
            uploadingPhotos: false,
            parentQuestionId,
            subQuestions: [],
        };

        const rawSubQuestions = rawQuestion.subQuestionsData || [];
        if (Array.isArray(rawSubQuestions) && rawSubQuestions.length > 0) {
            question.subQuestions = rawSubQuestions
                .map((sub: any) => {
                    if (allQuestions && sub.id) {
                        const fullSubQuestion = allQuestions.find((q: any) => String(q.id) === String(sub.id));
                        if (fullSubQuestion) {
                            return this.mapQuestion(fullSubQuestion, answersMap, rawQuestion.id, allQuestions);
                        }
                    }
                    return this.mapQuestion(sub, answersMap, rawQuestion.id, allQuestions);
                })
                .sort((a: Question, b: Question) => (a.order || 0) - (b.order || 0));
        }

        return question;
    }

    private sortQuestionsByOrder(questions: Question[]): Question[] {
        if (!questions || questions.length === 0) {
            return [];
        }

        const sorted = [...questions].sort((a, b) => {
            const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
            const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
            if (orderA === orderB) {
                const nameA = (a.name || '').toLowerCase();
                const nameB = (b.name || '').toLowerCase();
                return nameA.localeCompare(nameB);
            }
            return orderA - orderB;
        });

        sorted.forEach(question => {
            if (question.subQuestions && question.subQuestions.length > 0) {
                question.subQuestions = this.sortQuestionsByOrder(question.subQuestions);
            }
        });

        return sorted;
    }

    private flattenQuestions(questions: Question[]): Question[] {
        if (!questions || questions.length === 0) {
            return [];
        }

        const result: Question[] = [];

        questions.forEach(question => {
            result.push(question);
            if (question.subQuestions && question.subQuestions.length > 0) {
                result.push(...this.flattenQuestions(question.subQuestions));
            }
        });

        return result;
    }

    private getAllQuestions(section: Section): Question[] {
        if (!section) return [];
        if (section.allQuestions && section.allQuestions.length > 0) {
            return section.allQuestions;
        }
        if (section.questions && section.questions.length > 0) {
            section.allQuestions = this.flattenQuestions(section.questions);
            return section.allQuestions;
        }
        return [];
    }

    private findQuestionInSection(section: Section, questionId: string): Question | undefined {
        return this.getAllQuestions(section).find(q => q.id === questionId);
    }

    onAnswerChange(questionId: string, answer: any): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);

        if (question) {
            // Handle unselect logic: if clicking the same option that's already selected, set to null
            let finalAnswer = answer;
            
            // For radio buttons: if clicking the already selected option, unselect it (set to null)
            if (question.type === 'radio' && question.answer === answer) {
                finalAnswer = null;
            }
            
            // For checkboxes: if it's an empty array, set to null
            if (question.type === 'checkbox' && Array.isArray(answer) && answer.length === 0) {
                finalAnswer = null;
            }
            
            // Normalize answer: convert empty string to null
            const normalizedAnswer = 
                finalAnswer === null || finalAnswer === undefined || finalAnswer === '' || 
                (typeof finalAnswer === 'string' && finalAnswer.trim() === '') ||
                (Array.isArray(finalAnswer) && finalAnswer.length === 0)
                    ? null
                    : finalAnswer;
            
            // Set answer immediately for instant UI feedback
            question.answer = normalizedAnswer;
            
            // Force immediate change detection to update button states
            this.cdr.detectChanges();

            const optionValues = question.optionValue || {};

            if (normalizedAnswer === null) {
                question.answerValue = 0;
            } else if (optionValues && Object.prototype.hasOwnProperty.call(optionValues, normalizedAnswer)) {
                // Answer matches a key in optionValue (e.g., "yes", "no", "n/a") - use that value
                question.answerValue = Number(optionValues[normalizedAnswer]) || 0;
            } else if (question.type === 'text' || question.type === 'textarea') {
                // For text/textarea questions, check if they have optionValue defined
                // If optionValue exists, use the "yes" value (or max value) when text is entered
                // This ensures subquestions use their own optionValue, not the parent's
                if (optionValues && Object.keys(optionValues).length > 0) {
                    // Use "yes" value if available, otherwise use the maximum value from optionValue
                    const yesValue = optionValues['yes'] !== undefined ? Number(optionValues['yes']) : undefined;
                    const maxValue = Math.max(...Object.values(optionValues).map(v => Number(v) || 0));
                    question.answerValue = yesValue !== undefined ? yesValue : maxValue;
                } else {
                    // No optionValue defined, try to parse as number
                    const numericAnswer = Number(normalizedAnswer);
                    if (!isNaN(numericAnswer)) {
                        question.answerValue = numericAnswer;
                    } else if (question.answerValue === undefined || question.answerValue === null) {
                        question.answerValue = 0;
                    }
                }
            } else {
                // For other question types without matching optionValue, default to 0
                question.answerValue = 0;
            }

            // Calculate section score and grade immediately when answer changes
            this.calculateSectionScoreLocal(currentSection);
            
            // Force change detection again to update UI with new grade/score
            this.cdr.detectChanges();
            
            // Trigger auto-save after a delay - only for this specific question
            this.triggerAutoSave(questionId);
        }
    }

    autoSaveAnswer(questionId: string, answer: any): void {
        const currentSection = this.sections[this.currentSectionIndex];

        if (!this.surveyId || !currentSection?.id || !questionId) {
            return;
        }

        // Normalize answer: convert empty string to null
        const normalizedAnswer = 
            answer === null || answer === undefined || answer === '' || 
            (typeof answer === 'string' && answer.trim() === '')
                ? null
                : answer;

        // Allow null answers to be saved (for clearing previously saved answers)
        const answerString = normalizedAnswer === null ? null : (typeof normalizedAnswer === 'string' ? normalizedAnswer : String(normalizedAnswer));

        const questionRef = this.findQuestionInSection(currentSection, questionId);
        const payload = {
            answer: answerString,
            answerValue: Number(currentSection?.allQuestions?.find(q => q.id === questionId)?.answerValue ?? 0) || 0,
            comment: questionRef?.comment || undefined,
        } as { answer: string | null; answerValue?: number; comment?: string };

        if (questionRef?.answerId) {
            // Calculate section status before updating
            this.calculateSectionScoreLocal(currentSection);
            
            // When unselecting (answer is null), ensure section status is IN_PROGRESS if section has any activity
            let sectionStatusToSend = currentSection.status;
            if (normalizedAnswer === null && currentSection.completed >= 0) {
                // If unselecting and section has any answers (completed >= 0 means section exists), set to IN_PROGRESS
                sectionStatusToSend = 'IN_PROGRESS';
            }
            
            const answerIdStr = typeof questionRef.answerId === 'number' ? questionRef.answerId.toString() : questionRef.answerId;
            this.svaService
                .updateSurveyAnswer(answerIdStr, {
                    ...payload,
                    sectionStatus: sectionStatusToSend,
                    surveyId: this.surveyId
                })
                .subscribe({
                    next: (response) => {
                        questionRef.hasSavedAnswer = true;
                        questionRef.originalAnswer = questionRef.answer;
                        if (response?.data?.comment !== undefined) {
                            questionRef.comment = response.data.comment || null;
                            questionRef.originalComment = response.data.comment || undefined;
                        }
                        setTimeout(() => {
                            this.loadSectionScores();
                        }, 1000);
                    },
                    error: () => {
                        this.message.error('Failed to update answer');
                    },
                });
        } else {
            // Calculate section status before saving
            this.calculateSectionScoreLocal(currentSection);
            
            // Always prefer backend status from sectionScores if available
            // This ensures we're using the backend's calculated status, not local calculation
            const backendScoreData = this.sectionScores.find(s => s.sectionCatalogId === currentSection.id);
            let sectionStatusToSend = backendScoreData?.status || currentSection.status;
            
            // When unselecting (answer is null), ensure section status is IN_PROGRESS if section has any activity
            if (normalizedAnswer === null && currentSection.completed >= 0) {
                // If unselecting and section has any answers (completed >= 0 means section exists), set to IN_PROGRESS
                sectionStatusToSend = 'IN_PROGRESS';
            }
            
            this.svaService
                .saveAnswer(
                    this.surveyId,
                    currentSection.id,
                    questionId,
                    { 
                        answer: answerString === null ? null : answerString, 
                        comment: payload.comment, 
                        sectionStatus: sectionStatusToSend
                    },
                    this.userId
                )
                .subscribe({
                    next: (response) => {
                        if (questionRef) {
                            questionRef.hasSavedAnswer = true;
                            questionRef.originalAnswer = questionRef.answer;
                            // Store answerId from response for future PATCH updates
                            if (response?.data?.id !== undefined) {
                                questionRef.answerId = response.data.id;
                            }
                            if (response?.data?.comment !== undefined) {
                                questionRef.comment = response.data.comment || null;
                                questionRef.originalComment = response.data.comment || undefined;
                            }
                            // Preserve existing photos from response if provided
                            if (response?.data?.photos && Array.isArray(response.data.photos)) {
                                questionRef.photos = response.data.photos;
                            }
                        }
                        setTimeout(() => {
                            this.loadSectionScores();
                        }, 1000);
                    },
                    error: () => {
                        this.message.error('Failed to save answer');
                    },
                });
        }
    }

    loadSectionScores(silent: boolean = false): void {
        // Don't show loading indicator for autosave - update silently
        if (!silent && !this.autoSaving) {
            this.loadingScores = true;
        }

        this.svaService.getSectionScores(this.surveyId, this.userId).subscribe({
            next: response => {
                this.sectionScores = response.data || [];
                this.sections.forEach(section => {
                    const scoreData = this.sectionScores.find(s => s.sectionCatalogId === section.id);
                    // Store backend status before local calculation to preserve it
                    // Normalize to uppercase to match template comparison logic
                    const backendStatus = scoreData?.status ? scoreData.status.toUpperCase().trim() : null;
                    
                    if (scoreData) {
                        section.score = scoreData.score;
                        section.maxScore = scoreData.maxScore;
                        // Always use backend status as source of truth (normalized to uppercase)
                        if (backendStatus) {
                            section.status = backendStatus;
                        }
                        // Only set grade from server if it's not null, otherwise let local calculation handle it
                        // This handles the case where server returns null for grade when no answers are saved
                        if (scoreData.grade !== null && scoreData.grade !== undefined) {
                            section.grade = scoreData.grade;
                        }
                    }
                    // Recalculate local score/grade to ensure it matches current answer state
                    // This ensures that when answers are deselected, the grade updates immediately
                    // even if server response hasn't been recalculated yet
                    // Also handles the case where server returns null grade or maxScore 0
                    // Note: Status is preserved from backend and won't be overwritten by local calculation
                    this.calculateSectionScoreLocal(section);
                    
                    // Restore backend status after local calculation (in case it was overwritten)
                    // Ensure it's normalized to uppercase for consistent color matching in template
                    if (backendStatus) {
                        section.status = backendStatus;
                    }
                });

                this.loadingScores = false;
                this.cdr.detectChanges();
            },
            error: error => {
                this.loadingScores = false;
                this.cdr.detectChanges();
            },
        });

        this.svaService.getOverallScore(this.surveyId, this.userId).subscribe({
            next: response => {
                this.overallScore = response.data;
            },
            error: () => {},
        });
    }

    getOptionValue(question: Question, optionKey: string): number {
        return question.optionValue[optionKey] || 0;
    }

    updateSectionProgress(): void {
        const currentSection = this.sections[this.currentSectionIndex];
        this.calculateSectionScoreLocal(currentSection);
    }

    calculateSectionScoreLocal(section: Section): void {
        // Get all questions including sub-questions
        const allQuestions = this.getAllQuestions(section);
        
        // Filter out sub-questions (questions with parentQuestionId) for score/grade calculations only
        const mainQuestions = allQuestions.filter(q => !q.parentQuestionId);
        
        // Count all questions including sub-questions for total count
        const totalQuestions = allQuestions.length;
        
        // Count answered main questions only (exclude sub-questions from completed count for score calculation)
        // A question is considered answered only if it has a non-empty value
        const answeredMainQuestions = mainQuestions.filter(q => {
            // Normalize answer: convert null, undefined, empty string, or whitespace-only strings to empty
            const normalizedAnswer = 
                q.answer === null || 
                q.answer === undefined || 
                q.answer === '' || 
                (typeof q.answer === 'string' && q.answer.trim() === '')
                    ? null
                    : q.answer;
            
            // Question is answered only if normalized answer is not null
            return normalizedAnswer !== null;
        });

        // Update section totals - include sub-questions in total count
        section.total = totalQuestions;
        // For completed count, we can count all answered questions or just main questions
        // Since score is based on main questions, let's count all answered questions for progress tracking
        const answeredAllQuestions = allQuestions.filter(q => {
            const normalizedAnswer = 
                q.answer === null || 
                q.answer === undefined || 
                q.answer === '' || 
                (typeof q.answer === 'string' && q.answer.trim() === '')
                    ? null
                    : q.answer;
            return normalizedAnswer !== null;
        });
        section.completed = answeredAllQuestions.length;

        // Calculate score from main questions only (exclude sub-questions)
        if (!section.maxScore || section.maxScore === 0) {
            section.maxScore = this.calculateMaxScore(mainQuestions);
        }

        let score = 0;
        answeredMainQuestions.forEach(question => {
            const optionValues = question.optionValue || {};
            const hasMappedValue = optionValues && Object.prototype.hasOwnProperty.call(optionValues, question.answer);
            const mappedValue = hasMappedValue ? Number(optionValues[question.answer]) : undefined;
            const answerValue = !isNaN(mappedValue as number) ? (mappedValue as number) : Number(question.answerValue);
            score += !isNaN(answerValue) ? answerValue : 0;
        });

        section.score = score;
        
        // If no answers have been provided yet (score === 0), grade should be N/A
        // Also if maxScore is 0, grade should be N/A
        // Note: We check answeredMainQuestions.length instead of section.completed for grade calculation
        if ((answeredMainQuestions.length === 0 && score === 0) || !section.maxScore || section.maxScore === 0) {
            section.grade = 'N/A';
        } else {
            section.grade = this.calculateGradeLocal(score, section.maxScore, section.section);
        }

        // Only update status locally if backend status is not available
        // Backend status is the source of truth and should not be overwritten
        if (!section.status || section.status === '') {
            // Update status based on completion (using all questions including sub-questions)
            if (section.completed === section.total) {
                section.status = 'COMPLETED';
            } else if (section.completed > 0) {
                section.status = 'IN_PROGRESS';
            } else {
                section.status = 'PENDING';
            }
        }
    }

    calculateGradeLocal(score: number, maxScore: number, section?: number): string {
        const SCORE_A = 90;
        const SCORE_B = 80;
        const SCORE_C = 70;

        // Use section-specific default max scores as fallback
        let max = maxScore;
        if (!max || max === 0) {
            if (section === 1) {
                max = 100;
            } else if (section === 2) {
                max = 145;
            } else if (section === 3) {
                max = 600;
            } else if (section === 4) {
                max = 100;
            } else if (section === 5) {
                max = 100;
            } else {
                return 'N/A';
            }
        }

        const scoreA = (SCORE_A * max) / 100;
        const scoreB = (SCORE_B * max) / 100;
        const scoreC = (SCORE_C * max) / 100;

        let calculatedGrade = 'D';
        if (score >= scoreA) calculatedGrade = 'A';
        else if (score >= scoreB) calculatedGrade = 'B';
        else if (score >= scoreC) calculatedGrade = 'C';

        return calculatedGrade;
    }

    private changeSection(index: number): void {
        if (index < 0 || index >= this.sections.length) {
            return;
        }

        // Update the tab highlight immediately for responsive UX.
        this.tabSelectedIndex = index;

        // Prevent the global page spinner from showing while switching sections.
        // Section switching should only display the sectionLoading indicator.
        this.loading = false;

        this.sectionLoading = true;
        // Force the spinner to render before the section content changes.
        // We intentionally delay updating currentSectionIndex so the UI shows a loading state
        // instead of briefly displaying the previous section's answers while heavy rendering happens.
        this.cdr.detectChanges();

        setTimeout(() => {
            this.currentSectionIndex = index;
            this.cdr.detectChanges();

            // Allow the new section DOM to start rendering before scrolling.
            setTimeout(() => {
                if (!this.suppressNextSectionScrollToTop) {
                    // When switching sections inside the form, don't scroll the overall page.
                    // Only reset the inner questions list to the top.
                    this.resetQuestionsContainerToTop();
                }
                this.suppressNextSectionScrollToTop = false;
                this.sectionLoading = false;
                this.cdr.markForCheck();
            }, 150);
        }, 0);
    }

    nextSection(): void {
        if (this.tabSelectedIndex < this.sections.length - 1) {
            this.changeSection(this.tabSelectedIndex + 1);
        }
    }

    previousSection(): void {
        if (this.tabSelectedIndex > 0) {
            this.changeSection(this.tabSelectedIndex - 1);
        }
    }

    goToSection(index: number): void {
        this.changeSection(index);
    }

    navigateToTargetSection(): void {
        if (!this.targetSectionId || this.sections.length === 0) {
            return;
        }

        // Don't scroll/highlight if survey is already submitted
        if (this.isSurveySubmitted) {
            this.cleanupQueryParameters();
            return;
        }

        const sectionIndex = this.sections.findIndex(
            s => s.id === this.targetSectionId || (s as any).sectionCatalogId === this.targetSectionId
        );

        if (sectionIndex === -1) {
            this.cleanupQueryParameters();
            return;
        }

        // Setting currentSectionIndex can trigger nzSelectedIndexChange => changeSection() which scrolls to top.
        // Suppress that scroll so we can scroll directly to the target question/first unanswered.
        this.suppressNextSectionScrollToTop = true;
        this.tabSelectedIndex = sectionIndex;
        this.currentSectionIndex = sectionIndex;

        if (this.skipAutoScrollAfterReload) {
            this.skipAutoScrollAfterReload = false;
            this.cleanupQueryParameters();
            return;
        }

        setTimeout(() => {
            const section = this.sections[sectionIndex];

            if (this.targetQuestionId) {
                this.scrollToQuestion(this.targetQuestionId);
            } else {
                // Use getAllQuestions to include sub-questions
                const allQuestions = this.getAllQuestions(section);
                // Find first unanswered question - check for null, undefined, or empty string (including trimmed)
                const firstUnanswered = allQuestions.find(q => {
                    const answer = q.answer;
                    return answer === null || answer === undefined || answer === '' || (typeof answer === 'string' && answer.trim() === '');
                });

                if (firstUnanswered) {
                    this.scrollToQuestion(firstUnanswered.id);
                } else {
                    if (allQuestions.length > 0) {
                        this.scrollToQuestion(allQuestions[0].id);
                    }
                }
            }

            setTimeout(() => {
                this.cleanupQueryParameters();
            }, 500);
        }, 300);
    }

    cleanupQueryParameters(): void {
        const anchorEl = (document.querySelector('.questions-scroll-container') as HTMLElement | null) ||
            (document.querySelector('.sva-survey-container') as HTMLElement | null);
        const scrollParent = anchorEl ? this.getScrollableParent(anchorEl) : null;
        const savedScrollTop = scrollParent ? scrollParent.scrollTop : window.pageYOffset;

        this.router
            .navigate([], {
                relativeTo: this.route,
                queryParams: {},
                replaceUrl: true,
            })
            .then(() => {
                setTimeout(() => {
                    if (scrollParent) {
                        scrollParent.scrollTo({ top: savedScrollTop, behavior: 'auto' });
                    } else {
                        window.scrollTo({ top: savedScrollTop, behavior: 'auto' });
                    }
                }, 0);
            });

        this.targetSectionId = null;
        this.targetQuestionId = '';
    }

    private getScrollableParent(startElement: HTMLElement): HTMLElement | null {
        let el: HTMLElement | null = startElement.parentElement;

        while (el && el !== document.body) {
            const style = window.getComputedStyle(el);
            const overflowY = style.overflowY;
            const canScrollY = (overflowY === 'auto' || overflowY === 'scroll') && el.scrollHeight > el.clientHeight;

            if (canScrollY) {
                return el;
            }

            el = el.parentElement;
        }

        return null;
    }

    private scrollPageToElement(target: HTMLElement, offset = 100, behavior: ScrollBehavior = 'auto'): void {
        const scrollParent = this.getScrollableParent(target);

        if (scrollParent) {
            const parentRect = scrollParent.getBoundingClientRect();
            const targetRect = target.getBoundingClientRect();
            const targetTopInParent = targetRect.top - parentRect.top + scrollParent.scrollTop;

            const currentTop = scrollParent.scrollTop;
            const desiredTop = Math.max(0, targetTopInParent - offset);
            // Avoid tiny adjustments that can create a visible "bounce".
            if (Math.abs(currentTop - desiredTop) > 8) {
                scrollParent.scrollTo({ top: desiredTop, behavior });
            }
            return;
        }

        const targetRect = target.getBoundingClientRect();
        const absoluteTop = targetRect.top + window.pageYOffset;

        const desiredTop = Math.max(0, absoluteTop - offset);
        if (Math.abs(window.pageYOffset - desiredTop) > 8) {
            window.scrollTo({ top: desiredTop, behavior });
        }
    }

    private getTopScrollOffset(): number {
        // Try to account for fixed/sticky headers so the survey section doesn't end up hidden.
        // We only consider elements that are actually fixed/sticky at the top.
        const candidates = Array.from(
            document.querySelectorAll<HTMLElement>('header, nz-header, .ant-layout-header, .navbar, .topbar')
        );

        let offset = 0;

        for (const el of candidates) {
            const style = window.getComputedStyle(el);
            const pos = style.position;
            const top = parseFloat(style.top || '0');
            if ((pos === 'fixed' || pos === 'sticky') && top === 0) {
                offset += el.offsetHeight;
            }
        }

        // Add a little breathing room under headers.
        return Math.max(0, offset + 16);
    }

    private getSurveySectionContainer(startElement: HTMLElement): HTMLElement {
        // Prefer the nz-card that wraps the tabset + section header (the "survey section container").
        const card = startElement.closest('nz-card') as HTMLElement | null;
        return card || startElement;
    }

    private resetQuestionsContainerToTop(): void {
        setTimeout(() => {
            const questionsContainer = document.querySelector('.questions-scroll-container') as HTMLElement | null;
            if (questionsContainer) {
                questionsContainer.scrollTop = 0;
            }
        }, 0);
    }

    scrollToQuestion(questionId: string): void {
        // Don't scroll/highlight if survey is already submitted
        if (this.isSurveySubmitted) {
            return;
        }

        const seq = ++this.scrollSequenceId;

        setTimeout(() => {
            if (seq !== this.scrollSequenceId) return;
            const element = document.getElementById(`question-${questionId}`);
            if (element) {
                const questionsContainer = element.closest('.questions-scroll-container') as HTMLElement | null;

                if (questionsContainer) {
                    const pageOffset = this.getTopScrollOffset();

                    // Phase 1: scroll the whole screen to the SVA section container and stop there.
                    const sectionContainer = this.getSurveySectionContainer(questionsContainer);
                    this.scrollPageToElement(sectionContainer, pageOffset, 'auto');

                    // Phase 2: after the page settles, scroll the questions container to the target question.
                    setTimeout(() => {
                        if (seq !== this.scrollSequenceId) return;

                        // Keep the page anchored on the same section container (avoid snapping the page to a new position).
                        // Only re-apply if the section moved out of view due to layout changes.
                        const sectionRect = sectionContainer.getBoundingClientRect();
                        if (sectionRect.top < 0 || sectionRect.top > 200) {
                            this.scrollPageToElement(sectionContainer, pageOffset, 'auto');
                        }

                        const containerRect = questionsContainer.getBoundingClientRect();
                        const elementRect = element.getBoundingClientRect();

                        const isAlreadyVisible =
                            elementRect.top >= containerRect.top + 8 && elementRect.bottom <= containerRect.bottom - 8;

                        if (!isAlreadyVisible) {
                            const targetTop = elementRect.top - containerRect.top + questionsContainer.scrollTop;
                            questionsContainer.scrollTo({ top: Math.max(0, targetTop - 16), behavior: 'smooth' });
                        }
                    }, 220);
                } else {
                    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
                element.classList.add('highlight-question');
                setTimeout(() => {
                    element.classList.remove('highlight-question');
                }, 2000);
            }
        }, 200);
    }

    saveProgress(): void {
        // IMPORTANT: This method only saves progress - it does NOT submit the survey
        // Survey submission must be done explicitly by the user clicking the Submit button
        this.saving = true;
        const activeSectionId = this.sections[this.currentSectionIndex]?.id ?? null;

        const answersToSave: Array<{
            surveyId: string;
            sectionId: string;
            questionId: string;
            answerId?: string;
            hasSavedAnswer?: boolean;
            answer: string | null;
            comment?: string;
            photos?: File[];
        }> = [];

        this.sections.forEach(section => {
            this.getAllQuestions(section).forEach(question => {
                // Normalize answer: convert empty string to null
                const normalizedAnswer = 
                    question.answer === null || question.answer === undefined || question.answer === '' || 
                    (typeof question.answer === 'string' && question.answer.trim() === '')
                        ? null
                        : question.answer;
                
                // Normalize original answer for comparison
                const normalizedOriginalAnswer = 
                    question.originalAnswer === null || question.originalAnswer === undefined || question.originalAnswer === '' || 
                    (typeof question.originalAnswer === 'string' && question.originalAnswer.trim() === '')
                        ? null
                        : question.originalAnswer;
                
                // Check if answer has actually changed from original (using normalized values)
                const answerChanged = normalizedAnswer !== normalizedOriginalAnswer;
                
                // Skip comments and photos for sub-questions
                const isSubQuestion = !!question.parentQuestionId;
                
                // Check if there's new data (comments) that needs to be saved
                // Photos are uploaded immediately, so they don't need to be included here
                // Skip comments for sub-questions
                const hasNewData = !isSubQuestion && question.comment && question.comment.trim() !== '';

                // Check if comment has changed (including when it's cleared)
                // Skip comments for sub-questions
                const currentComment = !isSubQuestion && question.comment ? question.comment.trim() : '';
                const originalComment = !isSubQuestion && question.originalComment ? question.originalComment.trim() : '';
                const commentChanged = !isSubQuestion && currentComment !== originalComment;

                // Only include questions that:
                // 1. Have changed (answer is different from original), OR
                // 2. Are being cleared (had a saved answer, now null), OR
                // 3. Have new data (comments) that needs saving (only for main questions), OR
                // 4. Have an answer but haven't been saved yet, OR
                // 5. Comment has changed (including when cleared, only for main questions)
                const shouldSave = 
                    answerChanged || // Answer changed from original
                    (question.hasSavedAnswer && normalizedAnswer === null) || // Clearing a previously saved answer
                    hasNewData || // Has new comments (only for main questions)
                    (!question.hasSavedAnswer && normalizedAnswer !== null) || // New answer not yet saved
                    commentChanged; // Comment changed (including when cleared, only for main questions)

                if (shouldSave) {
                    // Explicitly send empty string when comment is cleared, not undefined
                    // Don't send comments for sub-questions
                    const commentToSend = !isSubQuestion && question.comment !== undefined ? (question.comment || '') : undefined;
                    answersToSave.push({
                        surveyId: this.surveyId,
                        sectionId: section.id,
                        questionId: question.id,
                        answerId: question.answerId ? (typeof question.answerId === 'number' ? question.answerId.toString() : question.answerId) : undefined,
                        hasSavedAnswer: !!question.hasSavedAnswer,
                        answer: normalizedAnswer,
                        comment: commentToSend,
                        // Photos are uploaded immediately, so they don't need to be included here
                    });
                }
            });
        });

        if (answersToSave.length === 0) {
            this.saving = false;
            this.message.info('All answers are already saved');
            return;
        }

        let savedCount = 0;
        const saveNextAnswer = (index: number) => {
            if (index >= answersToSave.length) {
                this.saving = false;
                this.message.success(`Progress saved! ${savedCount} answer(s) saved successfully`);

                answersToSave.forEach(answerData => {
                    const section = this.sections.find(s => s.id === answerData.sectionId);
                    if (section) {
                        const question = this.findQuestionInSection(section, answerData.questionId);
                        if (question) {
                            question.hasSavedAnswer = true;
                            // Photos are uploaded immediately, so no need to clear selectedPhotos
                        }
                    }
                });

                // Reload data after saving - but DO NOT submit the survey
                // Survey submission must be done explicitly by user clicking Submit button
                setTimeout(() => {
                    if (activeSectionId) {
                        this.targetSectionId = activeSectionId;
                        this.targetQuestionId = '';
                        this.skipAutoScrollAfterReload = true;
                    }
                    // Reload survey data to get updated overall status (same as overview page)
                    this.svaService.getSurveyDetailsWithScores(this.surveyId, this.userId).subscribe({
                        next: response => {
                            if (response.data?.survey) {
                                this.survey = response.data.survey;
                                const surveyStatus = (this.survey?.status || '').toUpperCase();
                                // Update isSurveySubmitted based on overall status
                                this.isSurveySubmitted = surveyStatus === 'COMPLETED';
                            }
                            this.loadSectionScores();
                            this.loadSectionsAndQuestions();
                        },
                        error: () => {
                            // If reload fails, still reload sections
                            this.loadSectionScores();
                            this.loadSectionsAndQuestions();
                        }
                    });
                }, 1000);
                return;
            }

            const answerData = answersToSave[index];
            // Use PATCH if answerId exists (answer was previously saved)
            const shouldPatch = !!answerData.answerId && !(answerData.photos && answerData.photos.length > 0);

            if (shouldPatch) {
                // Get section and update question answer in memory BEFORE calculating status
                const section = this.sections.find(s => s.id === answerData.sectionId);
                if (section) {
                    const question = this.findQuestionInSection(section, answerData.questionId);
                    if (question) {
                        // Update question answer in memory to reflect the change being saved
                        question.answer = answerData.answer;
                    }
                    // Now calculate status with updated answer values
                    this.calculateSectionScoreLocal(section);
                }
                this.svaService
                    .updateSurveyAnswer(answerData.answerId!, {
                        answer: answerData.answer === null ? null : answerData.answer,
                        answerValue: (() => {
                            if (answerData.answer === null) return 0;
                            const section = this.sections.find(s => s.id === answerData.sectionId);
                            const question = section ? this.findQuestionInSection(section, answerData.questionId) : undefined;
                            // Use the question's answerValue which is already correctly calculated
                            // This ensures each question (main or subquestion) uses its own optionValue
                            return Number(question?.answerValue ?? 0) || 0;
                        })(),
                        comment: answerData.comment,
                        sectionStatus: section?.status,
                        surveyId: answerData.surveyId,
                    })
                    .subscribe({
                        next: response => {
                            savedCount++;
                            const section = this.sections.find(s => s.id === answerData.sectionId);
                            if (section) {
                                const question = this.findQuestionInSection(section, answerData.questionId);
                                if (question) {
                                    question.hasSavedAnswer = true;
                                    question.originalAnswer = question.answer;
                                    // Store answerId from response for future PATCH updates
                                    if (response?.data?.id !== undefined) {
                                        question.answerId = response.data.id;
                                    }
                                    // Always update comment from response, even if it's empty/null (to clear it)
                                    if (response.data?.comment !== undefined) {
                                        question.comment = response.data.comment === '' ? null : (response.data.comment || null);
                                        question.originalComment = response.data.comment === '' ? undefined : (response.data.comment || undefined);
                                    } else if (answerData.comment === '') {
                                        // If we sent empty string but response doesn't include comment, clear it locally
                                        question.comment = undefined;
                                        question.originalComment = undefined;
                                    }
                                }
                            }
                            saveNextAnswer(index + 1);
                        },
                        error: () => {
                            saveNextAnswer(index + 1);
                        },
                    });
            } else {
                // Get section and calculate status before saving
                const section = this.sections.find(s => s.id === answerData.sectionId);
                if (section) {
                    this.calculateSectionScoreLocal(section);
                }
                this.svaService
                    .saveAnswer(
                        answerData.surveyId,
                        answerData.sectionId,
                        answerData.questionId,
                        {
                            answer: answerData.answer === null ? null : answerData.answer,
                            comment: answerData.comment,
                            sectionStatus: section?.status,
                        },
                        this.userId
                    )
                    .subscribe({
                        next: response => {
                            savedCount++;
                            const section = this.sections.find(s => s.id === answerData.sectionId);
                            if (section) {
                                const question = this.findQuestionInSection(section, answerData.questionId);
                                if (question) {
                                    question.hasSavedAnswer = true;
                                    question.originalAnswer = question.answer;
                                    if (response.data?.photos && Array.isArray(response.data.photos)) {
                                        const newPhotos = response.data.photos.filter((url: string) => !question.photos?.includes(url));
                                        question.photos = [...(question.photos || []), ...newPhotos];
                                        // Initialize photoDescriptions if not exists
                                        if (!question.photoDescriptions) {
                                            question.photoDescriptions = {};
                                        }
                                    }

                                    // Always update comment from response, even if it's empty/null (to clear it)
                                    if (response.data?.comment !== undefined) {
                                        question.comment = response.data.comment === '' ? null : (response.data.comment || null);
                                        question.originalComment = response.data.comment === '' ? undefined : (response.data.comment || undefined);
                                    } else if (answerData.comment === '') {
                                        // If we sent empty string but response doesn't include comment, clear it locally
                                        question.comment = undefined;
                                        question.originalComment = undefined;
                                    }

                                    // Photos are uploaded immediately, so no need to clear selectedPhotos
                                }
                            }
                            saveNextAnswer(index + 1);
                        },
                        error: () => {
                            saveNextAnswer(index + 1);
                        },
                    });
            }
        };

        saveNextAnswer(0);
    }

    triggerAutoSave(questionId?: string): void {
        // Clear existing timer to reset the debounce delay
        // This ensures we wait for the user to pause before saving
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
        }

        // Don't auto-save if already saving (manual save) or autosaving
        if (this.saving || this.autoSaving) {
            return;
        }

        // Set new timer to trigger auto-save after delay
        // When user answers multiple questions quickly, this timer keeps resetting
        // Only after user pauses (no new answers for 500ms) will the save trigger
        // If questionId is provided, only save that specific question
        // Otherwise, save all pending changes to batch multiple answers
        this.autoSaveTimer = setTimeout(() => {
            // Pass questionId to save only the currently editing question
            this.autoSaveProgress(questionId);
        }, this.autoSaveDelay);
    }

    triggerCommentAutoSave(questionId: string): void {
        // Clear existing comment timer to reset the debounce delay
        // This ensures we wait for the user to stop typing (2 seconds) before saving
        if (this.commentAutoSaveTimer) {
            clearTimeout(this.commentAutoSaveTimer);
        }

        // Don't auto-save if already saving (manual save) or autosaving
        if (this.saving || this.autoSaving) {
            return;
        }

        // Set new timer to trigger auto-save after 2 second delay
        // When user is typing comments, this timer keeps resetting
        // Only after user stops typing for 2 seconds will the save trigger
        this.commentAutoSaveTimer = setTimeout(() => {
            // Pass questionId to save only the currently editing question
            this.autoSaveProgress(questionId);
        }, this.commentAutoSaveDelay);
    }

    autoSaveProgress(questionId?: string): void {
        // Don't auto-save if already saving (manual save) or autosaving
        if (this.saving || this.autoSaving) {
            return;
        }

        this.autoSaving = true;
        const activeSectionId = this.sections[this.currentSectionIndex]?.id ?? null;

        const answersToSave: Array<{
            surveyId: string;
            sectionId: string;
            questionId: string;
            answerId?: string;
            hasSavedAnswer?: boolean;
            answer: string | null;
            comment?: string;
            photos?: File[];
        }> = [];

        // If questionId is provided, only save that specific question
        // Otherwise, save all changed questions (backward compatibility)
        if (questionId) {
            // Find the specific question to save
            let questionToSave: Question | undefined;
            let sectionForQuestion: Section | undefined;

            for (const section of this.sections) {
                questionToSave = this.findQuestionInSection(section, questionId);
                if (questionToSave) {
                    sectionForQuestion = section;
                    break;
                }
            }

            if (questionToSave && sectionForQuestion) {
                // Normalize answer: convert empty string to null
                const normalizedAnswer = 
                    questionToSave.answer === null || questionToSave.answer === undefined || questionToSave.answer === '' || 
                    (typeof questionToSave.answer === 'string' && questionToSave.answer.trim() === '')
                        ? null
                        : questionToSave.answer;
                
                // Normalize original answer for comparison
                const normalizedOriginalAnswer = 
                    questionToSave.originalAnswer === null || questionToSave.originalAnswer === undefined || questionToSave.originalAnswer === '' || 
                    (typeof questionToSave.originalAnswer === 'string' && questionToSave.originalAnswer.trim() === '')
                        ? null
                        : questionToSave.originalAnswer;
                
                // Check if answer has actually changed from original (using normalized values)
                const answerChanged = normalizedAnswer !== normalizedOriginalAnswer;
                
                // Skip comments and photos for sub-questions
                const isSubQuestion = !!questionToSave.parentQuestionId;
                
                // Check if there's new data (comments) that needs to be saved
                // Photos are uploaded immediately, so they don't need to be included here
                // Skip comments for sub-questions
                const hasNewData = !isSubQuestion && questionToSave.comment && questionToSave.comment.trim() !== '';

                // Check if comment has changed (including when it's cleared)
                // Skip comments for sub-questions
                const currentComment = !isSubQuestion && questionToSave.comment ? questionToSave.comment.trim() : '';
                const originalComment = !isSubQuestion && questionToSave.originalComment ? questionToSave.originalComment.trim() : '';
                const commentChanged = !isSubQuestion && currentComment !== originalComment;

                // Only include questions that:
                // 1. Have changed (answer is different from original), OR
                // 2. Are being cleared (had a saved answer, now null), OR
                // 3. Have new data (comments) that needs saving (only for main questions), OR
                // 4. Have an answer but haven't been saved yet, OR
                // 5. Comment has changed (including when cleared, only for main questions)
                const shouldSave = 
                    answerChanged || // Answer changed from original
                    (questionToSave.hasSavedAnswer && normalizedAnswer === null) || // Clearing a previously saved answer
                    hasNewData || // Has new comments (only for main questions)
                    (!questionToSave.hasSavedAnswer && normalizedAnswer !== null) || // New answer not yet saved
                    commentChanged; // Comment changed (including when cleared, only for main questions)

                if (shouldSave) {
                    // Explicitly send empty string when comment is cleared, not undefined
                    // Don't send comments for sub-questions
                    const commentToSend = !isSubQuestion && questionToSave.comment !== undefined ? (questionToSave.comment || '') : undefined;
                    answersToSave.push({
                        surveyId: this.surveyId,
                        sectionId: sectionForQuestion.id,
                        questionId: questionToSave.id,
                        answerId: questionToSave.answerId ? (typeof questionToSave.answerId === 'number' ? questionToSave.answerId.toString() : questionToSave.answerId) : undefined,
                        hasSavedAnswer: !!questionToSave.hasSavedAnswer,
                        answer: normalizedAnswer,
                        comment: commentToSend,
                        // Photos are uploaded immediately, so they don't need to be included here
                    });
                }
            }
        } else {
            // Original behavior: save all changed questions
            this.sections.forEach(section => {
                this.getAllQuestions(section).forEach(question => {
                    // Normalize answer: convert empty string to null
                    const normalizedAnswer = 
                        question.answer === null || question.answer === undefined || question.answer === '' || 
                        (typeof question.answer === 'string' && question.answer.trim() === '')
                            ? null
                            : question.answer;
                    
                    // Normalize original answer for comparison
                    const normalizedOriginalAnswer = 
                        question.originalAnswer === null || question.originalAnswer === undefined || question.originalAnswer === '' || 
                        (typeof question.originalAnswer === 'string' && question.originalAnswer.trim() === '')
                            ? null
                            : question.originalAnswer;
                    
                    // Check if answer has actually changed from original (using normalized values)
                    const answerChanged = normalizedAnswer !== normalizedOriginalAnswer;
                    
                    // Skip comments and photos for sub-questions
                    const isSubQuestion = !!question.parentQuestionId;
                    
                    // Check if there's new data (comments) that needs to be saved
                    // Photos are uploaded immediately, so they don't need to be included here
                    // Skip comments for sub-questions
                    const hasNewData = !isSubQuestion && question.comment && question.comment.trim() !== '';

                    // Check if comment has changed (including when it's cleared)
                    // Skip comments for sub-questions
                    const currentComment = !isSubQuestion && question.comment ? question.comment.trim() : '';
                    const originalComment = !isSubQuestion && question.originalComment ? question.originalComment.trim() : '';
                    const commentChanged = !isSubQuestion && currentComment !== originalComment;

                    // Only include questions that:
                    // 1. Have changed (answer is different from original), OR
                    // 2. Are being cleared (had a saved answer, now null), OR
                    // 3. Have new data (comments) that needs saving (only for main questions), OR
                    // 4. Have an answer but haven't been saved yet, OR
                    // 5. Comment has changed (including when cleared, only for main questions)
                    const shouldSave = 
                        answerChanged || // Answer changed from original
                        (question.hasSavedAnswer && normalizedAnswer === null) || // Clearing a previously saved answer
                        hasNewData || // Has new comments (only for main questions)
                        (!question.hasSavedAnswer && normalizedAnswer !== null) || // New answer not yet saved
                        commentChanged; // Comment changed (including when cleared, only for main questions)

                    if (shouldSave) {
                        // Explicitly send empty string when comment is cleared, not undefined
                        // Don't send comments for sub-questions
                        const commentToSend = !isSubQuestion && question.comment !== undefined ? (question.comment || '') : undefined;
                        answersToSave.push({
                            surveyId: this.surveyId,
                            sectionId: section.id,
                            questionId: question.id,
                            answerId: question.answerId ? (typeof question.answerId === 'number' ? question.answerId.toString() : question.answerId) : undefined,
                            hasSavedAnswer: !!question.hasSavedAnswer,
                            answer: normalizedAnswer,
                            comment: commentToSend,
                            // Photos are uploaded immediately, so they don't need to be included here
                        });
                    }
                });
            });
        }

        if (answersToSave.length === 0) {
            this.autoSaving = false;
            return;
        }

        let savedCount = 0;
        const saveNextAnswer = (index: number) => {
            if (index >= answersToSave.length) {
                this.autoSaving = false;

                // Check if survey was already submitted
                const wasSubmitted = this.isSurveySubmitted || this.isSurveyStatusComplete();

                answersToSave.forEach(answerData => {
                    const section = this.sections.find(s => s.id === answerData.sectionId);
                    if (section) {
                        const question = this.findQuestionInSection(section, answerData.questionId);
                        if (question) {
                            question.hasSavedAnswer = true;
                            // Only update originalAnswer/originalComment if survey is NOT submitted
                            // This preserves the "unsaved changes" state after submission
                            if (!wasSubmitted) {
                                question.originalAnswer = question.answer;
                                question.originalComment = question.comment || undefined;
                            }
                            if (answerData.photos && answerData.photos.length > 0) {
                                // Clean up blob URLs before clearing selectedPhotos
                                if (question.selectedPhotos) {
                                    question.selectedPhotos.forEach(selectedPhoto => {
                                        const file = selectedPhoto.file;
                                        if (this.photoPreviewUrlCache.has(file)) {
                                            const blobUrl = this.photoPreviewUrlCache.get(file);
                                            if (blobUrl) {
                                                URL.revokeObjectURL(blobUrl);
                                            }
                                            this.photoPreviewUrlCache.delete(file);
                                        }
                                    });
                                }
                                question.selectedPhotos = [];
                            }
                        }
                    }
                });

                // Reload section scores silently (no user notification)
                setTimeout(() => {
                    if (activeSectionId) {
                        this.targetSectionId = activeSectionId;
                        this.targetQuestionId = '';
                        this.skipAutoScrollAfterReload = true;
                    }
                    this.loadSectionScores(true); // Silent update during autosave
                }, 500);
                return;
            }

            const answerData = answersToSave[index];
            // Use PATCH if answerId exists (answer was previously saved)
            const shouldPatch = !!answerData.answerId && !(answerData.photos && answerData.photos.length > 0);

            if (shouldPatch) {
                // Get section and update question answer in memory BEFORE calculating status
                const section = this.sections.find(s => s.id === answerData.sectionId);
                if (section) {
                    const question = this.findQuestionInSection(section, answerData.questionId);
                    if (question) {
                        // Update question answer in memory to reflect the change being saved
                        question.answer = answerData.answer;
                    }
                    // Now calculate status with updated answer values
                    this.calculateSectionScoreLocal(section);
                }
                
                // Always prefer backend status from sectionScores if available
                // This ensures we're using the backend's calculated status, not local calculation
                const backendScoreData = this.sectionScores.find(s => s.sectionCatalogId === section?.id);
                let sectionStatusToSend = backendScoreData?.status || section?.status;
                
                // IMPORTANT: For submitted surveys, always preserve original section status to prevent auto-submission
                const wasSubmitted = this.isSurveySubmitted || this.isSurveyStatusComplete();
                if (wasSubmitted && backendScoreData?.status) {
                    // Always use backend status for submitted surveys
                    sectionStatusToSend = backendScoreData.status;
                }
                
                this.svaService
                    .updateSurveyAnswer(answerData.answerId!, {
                        answer: answerData.answer === null ? null : answerData.answer,
                        answerValue: (() => {
                            if (answerData.answer === null) return 0;
                            const section = this.sections.find(s => s.id === answerData.sectionId);
                            const question = section ? this.findQuestionInSection(section, answerData.questionId) : undefined;
                            return Number(question?.answerValue ?? 0) || 0;
                        })(),
                        comment: answerData.comment,
                        sectionStatus: sectionStatusToSend,
                        surveyId: answerData.surveyId,
                    })
                    .subscribe({
                        next: response => {
                            savedCount++;
                            const section = this.sections.find(s => s.id === answerData.sectionId);
                            if (section) {
                                const question = this.findQuestionInSection(section, answerData.questionId);
                                if (question) {
                                    question.hasSavedAnswer = true;
                                    // Only update originalAnswer/originalComment if survey is NOT submitted
                                    const wasSubmitted = this.isSurveySubmitted || this.isSurveyStatusComplete();
                                    if (!wasSubmitted) {
                                        question.originalAnswer = question.answer;
                                    }
                                    // Always update comment from response, even if it's empty/null (to clear it)
                                    if (response.data?.comment !== undefined) {
                                        question.comment = response.data.comment === '' ? null : (response.data.comment || null);
                                        // Only update originalComment if survey is NOT submitted
                                        if (!wasSubmitted) {
                                            question.originalComment = response.data.comment === '' ? undefined : (response.data.comment || undefined);
                                        }
                                    } else if (answerData.comment === '') {
                                        // If we sent empty string but response doesn't include comment, clear it locally
                                        question.comment = undefined;
                                        if (!wasSubmitted) {
                                            question.originalComment = undefined;
                                        }
                                    }
                                }
                            }
                            saveNextAnswer(index + 1);
                        },
                        error: () => {
                            saveNextAnswer(index + 1);
                        },
                    });
            } else {
                // Get section and update question answer in memory BEFORE calculating status
                const section = this.sections.find(s => s.id === answerData.sectionId);
                if (section) {
                    const question = this.findQuestionInSection(section, answerData.questionId);
                    if (question) {
                        // Update question answer in memory to reflect the change being saved
                        question.answer = answerData.answer;
                    }
                    // Now calculate status with updated answer values
                    this.calculateSectionScoreLocal(section);
                }
                
                // Set uploading state if photos are being uploaded
                const sectionForUpload = this.sections.find(s => s.id === answerData.sectionId);
                if (sectionForUpload) {
                    const questionForUpload = this.findQuestionInSection(sectionForUpload, answerData.questionId);
                    if (questionForUpload && answerData.photos && answerData.photos.length > 0) {
                        questionForUpload.uploadingPhotos = true;
                    }
                }
                
                // Always prefer backend status from sectionScores if available
                // This ensures we're using the backend's calculated status, not local calculation
                const backendScoreData = this.sectionScores.find(s => s.sectionCatalogId === section?.id);
                let sectionStatusToSend = backendScoreData?.status || section?.status;
                
                // IMPORTANT: For submitted surveys, always preserve original section status to prevent auto-submission
                const wasSubmitted = this.isSurveySubmitted || this.isSurveyStatusComplete();
                if (wasSubmitted && backendScoreData?.status) {
                    // Always use backend status for submitted surveys
                    sectionStatusToSend = backendScoreData.status;
                }
                
                this.svaService
                    .saveAnswer(
                        answerData.surveyId,
                        answerData.sectionId,
                        answerData.questionId,
                        {
                            answer: answerData.answer === null ? null : answerData.answer,
                            comment: answerData.comment,
                            sectionStatus: sectionStatusToSend,
                        },
                        this.userId
                    )
                    .subscribe({
                        next: response => {
                            savedCount++;
                            const section = this.sections.find(s => s.id === answerData.sectionId);
                            if (section) {
                                const question = this.findQuestionInSection(section, answerData.questionId);
                                if (question) {
                                    question.hasSavedAnswer = true;
                                    question.uploadingPhotos = false; // Clear loading state
                                    // Store answerId from response for future PATCH updates
                                    if (response?.data?.id !== undefined) {
                                        question.answerId = response.data.id;
                                    }
                                    // Only update originalAnswer/originalComment if survey is NOT submitted
                                    const wasSubmitted = this.isSurveySubmitted || this.isSurveyStatusComplete();
                                    if (!wasSubmitted) {
                                        question.originalAnswer = question.answer;
                                    }
                                    if (response.data?.photos && Array.isArray(response.data.photos)) {
                                        const newPhotos = response.data.photos.filter((url: string) => !question.photos?.includes(url));
                                        question.photos = [...(question.photos || []), ...newPhotos];
                                        // Initialize photoDescriptions if not exists
                                        if (!question.photoDescriptions) {
                                            question.photoDescriptions = {};
                                        }
                                    }

                                    if (response.data?.comment !== undefined) {
                                        question.comment = response.data.comment || null;
                                        // Only update originalComment if survey is NOT submitted
                                        if (!wasSubmitted) {
                                            question.originalComment = response.data.comment || undefined;
                                        }
                                    }

                                    // Photos are uploaded immediately, so no need to clear selectedPhotos
                                }
                            }
                            saveNextAnswer(index + 1);
                        },
                        error: () => {
                            // Clear loading state on error
                            const section = this.sections.find(s => s.id === answerData.sectionId);
                            if (section) {
                                const question = this.findQuestionInSection(section, answerData.questionId);
                                if (question) {
                                    question.uploadingPhotos = false;
                                }
                            }
                            saveNextAnswer(index + 1);
                        },
                    });
            }
        };

        saveNextAnswer(0);
    }

    submitSurvey(): void {
        this.saving = true;

        const answersToSave: Array<{
            surveyId: string;
            sectionId: string;
            questionId: string;
            answer: string | null;
            comment?: string;
            photos?: File[];
        }> = [];

        this.sections.forEach(section => {
            this.getAllQuestions(section).forEach(question => {
                // Normalize answer: convert empty string to null
                const normalizedAnswer = 
                    question.answer === null || question.answer === undefined || question.answer === '' || 
                    (typeof question.answer === 'string' && question.answer.trim() === '')
                        ? null
                        : question.answer;
                
                // Normalize original answer for comparison
                const normalizedOriginalAnswer = 
                    question.originalAnswer === null || question.originalAnswer === undefined || question.originalAnswer === '' || 
                    (typeof question.originalAnswer === 'string' && question.originalAnswer.trim() === '')
                        ? null
                        : question.originalAnswer;
                
                // Check if answer has actually changed from original (using normalized values)
                const answerChanged = normalizedAnswer !== normalizedOriginalAnswer;
                
                // Check if there's new data (comments) that needs to be saved
                // Photos are uploaded immediately, so they don't need to be included here
                const hasNewData = question.comment && question.comment.trim() !== '';

                // Only include questions that:
                // 1. Have changed (answer is different from original), OR
                // 2. Are being cleared (had a saved answer, now null), OR
                // 3. Have new data (comments) that needs saving, OR
                // 4. Have an answer but haven't been saved yet
                const shouldSave = 
                    answerChanged || // Answer changed from original
                    (question.hasSavedAnswer && normalizedAnswer === null) || // Clearing a previously saved answer
                    hasNewData || // Has new comments
                    (!question.hasSavedAnswer && normalizedAnswer !== null); // New answer not yet saved

                if (shouldSave) {
                    answersToSave.push({
                        surveyId: this.surveyId,
                        sectionId: section.id,
                        questionId: question.id,
                        answer: normalizedAnswer,
                        comment: question.comment || undefined,
                        // Photos are uploaded immediately, so they don't need to be included here
                    });
                }
            });
        });

        let savedCount = 0;
        const saveNextAnswer = (index: number) => {
            if (index >= answersToSave.length) {
                // Before submitting, ensure all sections are marked as complete
                this.sections.forEach(section => {
                    this.calculateSectionScoreLocal(section);
                });
                
                // Check if all sections are complete before submitting
                const allSectionsComplete = this.sections.every(section => this.isSectionComplete(section));
                if (!allSectionsComplete) {
                    this.saving = false;
                    this.message.warning('Please complete all sections before submitting the survey.');
                    return;
                }
                
                this.svaService.submitSurvey(this.surveyId).subscribe({
                    next: response => {
                        // Update all questions' originalAnswer and originalComment after successful submission
                        // This ensures the button shows "Survey Submitted" correctly
                        this.sections.forEach(section => {
                            this.getAllQuestions(section).forEach(question => {
                                question.originalAnswer = question.answer;
                                question.originalComment = question.comment || undefined;
                            });
                        });

                        this.saving = false;
                        this.isSurveySubmitted = true;
                        // Reload survey data to get updated status
                        this.svaService.getSurveyDetailsWithScores(this.surveyId, this.userId).subscribe({
                            next: surveyResponse => {
                                this.survey = surveyResponse.data.survey;
                                const surveyStatus = (this.survey?.status || '').toUpperCase();
                                this.isSurveySubmitted = surveyStatus === 'COMPLETED';
                                this.loadSectionScores();
                                this.message.success('Survey submitted successfully!');
                                this.cdr.detectChanges();
                                setTimeout(() => {
                                    this.router.navigate(['../overview', this.surveyId], { relativeTo: this.route });
                                }, 1500);
                            },
                            error: () => {
                                // If reload fails, still show success message
                                this.message.success('Survey submitted successfully!');
                                setTimeout(() => {
                                    this.router.navigate(['../overview', this.surveyId], { relativeTo: this.route });
                                }, 1500);
                            }
                        });
                    },
                    error: () => {
                        this.saving = false;
                        this.message.error('Failed to submit survey');
                    },
                });
                return;
            }

            const answerData = answersToSave[index];
            // Get section and calculate status before saving
            const section = this.sections.find(s => s.id === answerData.sectionId);
            if (section) {
                this.calculateSectionScoreLocal(section);
            }
            
            // Set uploading state if photos are being uploaded
            if (section && answerData.photos && answerData.photos.length > 0) {
                const question = this.findQuestionInSection(section, answerData.questionId);
                if (question) {
                    question.uploadingPhotos = true;
                }
            }
            
            this.svaService
                .saveAnswer(
                    answerData.surveyId,
                    answerData.sectionId,
                    answerData.questionId,
                    {
                        answer: answerData.answer === null ? null : answerData.answer,
                        comment: answerData.comment,
                        sectionStatus: section?.status,
                    },
                    this.userId
                )
                .subscribe({
                    next: response => {
                        savedCount++;
                        const section = this.sections.find(s => s.id === answerData.sectionId);
                        if (section) {
                            const question = this.findQuestionInSection(section, answerData.questionId);
                            if (question) {
                                question.hasSavedAnswer = true;
                                question.uploadingPhotos = false; // Clear loading state
                                // Store answerId from response for future PATCH updates
                                if (response?.data?.id !== undefined) {
                                    question.answerId = response.data.id;
                                }

                                if (response.data?.photos && Array.isArray(response.data.photos)) {
                                    const newPhotos = response.data.photos.filter((url: string) => !question.photos?.includes(url));
                                    question.photos = [...(question.photos || []), ...newPhotos];
                                }

                                // Always update comment from response, even if it's empty/null (to clear it)
                                if (response.data?.comment !== undefined) {
                                    question.comment = response.data.comment === '' ? null : (response.data.comment || null);
                                    question.originalComment = response.data.comment === '' ? undefined : (response.data.comment || undefined);
                                } else if (answerData.comment === '') {
                                    // If we sent empty string but response doesn't include comment, clear it locally
                                    question.comment = undefined;
                                    question.originalComment = undefined;
                                }

                                if (answerData.photos && answerData.photos.length > 0) {
                                    question.selectedPhotos = [];
                                }
                                
                                // Update original answer and comment after saving
                                question.originalAnswer = question.answer;
                            }
                        }
                        saveNextAnswer(index + 1);
                    },
                    error: () => {
                        // Clear loading state on error
                        const section = this.sections.find(s => s.id === answerData.sectionId);
                        if (section) {
                            const question = this.findQuestionInSection(section, answerData.questionId);
                            if (question) {
                                question.uploadingPhotos = false;
                            }
                        }
                        saveNextAnswer(index + 1);
                    },
                });
        };

        if (answersToSave.length === 0) {
            // Before submitting, ensure all sections are marked as complete
            this.sections.forEach(section => {
                this.calculateSectionScoreLocal(section);
            });
            
            // Check if all sections are complete before submitting
            const allSectionsComplete = this.sections.every(section => this.isSectionComplete(section));
            if (!allSectionsComplete) {
                this.saving = false;
                this.message.warning('Please complete all sections before submitting the survey.');
                return;
            }
            
            this.svaService.submitSurvey(this.surveyId).subscribe({
                next: response => {
                    // Update all questions' originalAnswer and originalComment after successful submission
                    // This ensures the button shows "Survey Submitted" correctly
                    this.sections.forEach(section => {
                        this.getAllQuestions(section).forEach(question => {
                            question.originalAnswer = question.answer;
                            question.originalComment = question.comment || undefined;
                        });
                    });

                    this.saving = false;
                    this.isSurveySubmitted = true;
                    // Reload survey data to get updated status
                    this.svaService.getSurveyDetailsWithScores(this.surveyId, this.userId).subscribe({
                        next: surveyResponse => {
                            this.survey = surveyResponse.data.survey;
                            const surveyStatus = (this.survey?.status || '').toUpperCase();
                            this.isSurveySubmitted = surveyStatus === 'COMPLETED';
                            this.loadSectionScores();
                            this.message.success('Survey submitted successfully!');
                            this.cdr.detectChanges();
                            setTimeout(() => {
                                this.router.navigate(['../overview', this.surveyId], { relativeTo: this.route });
                            }, 1500);
                        },
                        error: () => {
                            // If reload fails, still show success message
                            this.message.success('Survey submitted successfully!');
                            setTimeout(() => {
                                this.router.navigate(['../overview', this.surveyId], { relativeTo: this.route });
                            }, 1500);
                        }
                    });
                },
                error: () => {
                    this.saving = false;
                    this.message.error('Failed to submit survey');
                },
            });
            return;
        }

        saveNextAnswer(0);
    }

    getCurrentSection(): Section {
        return (
            this.sections[this.currentSectionIndex] || {
                id: '',
                name: '',
                section: 0,
                order: 0,
                questions: [],
                allQuestions: [],
                completed: 0,
                total: 0,
                score: 0,
                maxScore: 0,
            }
        );
    }

    formatStatus(status: string | undefined): string {
        if (!status) return 'PENDING';
        return status.toUpperCase().replace(/_/g, ' ');
    }

    getQuestionNumber(section: Section, questionIndex: number): number {
        return questionIndex + 1;
    }

    getSubQuestionLabel(section: Section, questionIndex: number, subQuestionIndex: number): string {
        const baseNumber = this.getQuestionNumber(section, questionIndex);
        const subLetter = String.fromCharCode(97 + subQuestionIndex);
        return `Q${baseNumber}${subLetter}`;
    }

    shouldShowSubsection(section: Section, questionIndex: number): boolean {
        const question = section?.questions?.[questionIndex];
        if (!question) return false;
        const currentSubsection = (question.subsection || '').trim();
        if (!currentSubsection) return false;
        if (questionIndex === 0) return true;
        const prevQuestion = section.questions[questionIndex - 1];
        const prevSubsection = (prevQuestion?.subsection || '').trim();
        return currentSubsection !== prevSubsection;
    }

    isSectionComplete(section: Section): boolean {
        if (!section) {
            return false;
        }

        const status = (section.status || '').toUpperCase();
        if (status === 'COMPLETED') {
            return true;
        }

        const totalQuestions = Number(section.total) || 0;
        const completedQuestions = Number(section.completed) || 0;
        return totalQuestions > 0 && completedQuestions >= totalQuestions;
    }

    getOverallProgress(): number {
        const totalQuestions = this.sections.reduce((sum, section) => sum + section.total, 0);
        const completedQuestions = this.sections.reduce((sum, section) => sum + section.completed, 0);
        return totalQuestions > 0 ? Math.round((completedQuestions / totalQuestions) * 100) : 0;
    }

    canSubmitSurvey(): boolean {
        if (this.saving) {
            return false;
        }
        if (!this.sections || this.sections.length === 0) {
            return false;
        }
        return this.sections.every(section => this.isSectionComplete(section));
    }

    hasInProgressSections(): boolean {
        if (!this.sections || this.sections.length === 0) {
            return false;
        }
        return this.sections.some(section => {
            const status = (section.status || '').toUpperCase();
            return status === 'IN_PROGRESS';
        });
    }

    hasUnsavedChangesAfterSubmission(): boolean {
        // Check if survey was submitted (either by flag or status)
        const wasSubmitted = this.isSurveySubmitted || this.isSurveyStatusComplete();
        if (!wasSubmitted || !this.sections || this.sections.length === 0) {
            return false;
        }
        
        // Check if any answer, comment, or photo has been changed from its original saved value
        return this.sections.some(section => {
            return this.getAllQuestions(section).some(question => {
                const normalizedAnswer = 
                    question.answer === null || question.answer === undefined || question.answer === '' || 
                    (typeof question.answer === 'string' && question.answer.trim() === '')
                        ? null
                        : question.answer;
                
                const normalizedOriginalAnswer = 
                    question.originalAnswer === null || question.originalAnswer === undefined || question.originalAnswer === '' || 
                    (typeof question.originalAnswer === 'string' && question.originalAnswer.trim() === '')
                        ? null
                        : question.originalAnswer;
                
                // Check if answer changed
                if (normalizedAnswer !== normalizedOriginalAnswer) {
                    return true;
                }
                
                // Check if comment has changed (compare with original saved comment)
                const currentComment = question.comment ? question.comment.trim() : '';
                const originalComment = question.originalComment ? question.originalComment.trim() : '';
                
                // Check if comment changed
                if (currentComment !== originalComment) {
                    return true;
                }
                
                // Photos are uploaded immediately, so there are no unsaved photos
                return false;
            });
        });
    }

    isSurveyStatusComplete(): boolean {
        // Check the overall survey status from API response (same logic as overview page)
        // This ensures consistency between overview and survey form pages
        if (!this.survey || !this.survey.status) {
            return false;
        }
        const surveyStatus = (this.survey.status || '').toUpperCase();
        // Only return true for actual completion statuses, not IN_PROGRESS
        return surveyStatus === 'COMPLETED';
    }

    getOverallSurveyStatus(): string {
        // Get the overall survey status from API response (same as overview page)
        // This is the source of truth for the survey status
        if (!this.survey || !this.survey.status) {
            return 'PENDING';
        }
        return (this.survey.status || 'PENDING').toUpperCase();
    }

    getSubmitButtonText(): string {
        // Use the overall survey status from API (same as overview page)
        const overallStatus = this.getOverallSurveyStatus();
        
        // If status is COMPLETED, check for changes
        if (overallStatus === 'COMPLETED') {
            // If there are unsaved changes after submission, show "Submit Survey" 
            // (user needs to manually submit again)
            if (this.hasUnsavedChangesAfterSubmission()) {
                return 'Submit Survey';
            }
            // No changes, show "Survey Submitted"
            return 'Survey Submitted';
        }
        
        // For IN_PROGRESS or PENDING status, show "Submit Survey"
        // This ensures the button text matches the actual survey status
        return 'Submit Survey';
    }

    getOverallScore(): number {
        const totalScore = this.sections.reduce((sum, section) => sum + section.score, 0);
        const totalMaxScore = this.sections.reduce((sum, section) => sum + section.maxScore, 0);
        return totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;
    }

    calculateGrade(score: number, maxScore: number, section?: number): string {
        return this.calculateGradeLocal(score, maxScore, section);
    }

    getTotalQuestionsAnswered(): number {
        return this.sections.reduce((sum, section) => sum + section.completed, 0);
    }

    getTotalQuestions(): number {
        return this.sections.reduce((sum, section) => sum + section.total, 0);
    }

    getSavedQuestionsCount(section: Section): number {
        const allQuestions = this.getAllQuestions(section);
        if (!allQuestions || allQuestions.length === 0) return 0;
        
        // Only count questions that have been saved AND have a non-null, non-empty answer
        return allQuestions.filter(q => {
            // Check if question has been saved
            if (q.hasSavedAnswer !== true) {
                return false;
            }
            
            // Normalize answer: convert null, undefined, empty string, or whitespace-only strings to null
            const normalizedAnswer = 
                q.answer === null || 
                q.answer === undefined || 
                q.answer === '' || 
                (typeof q.answer === 'string' && q.answer.trim() === '')
                    ? null
                    : q.answer;
            
            // Only count if answer is not null (has an actual value)
            return normalizedAnswer !== null;
        }).length;
    }

    toggleCommentInput(questionId: string): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);
        // Prevent comment functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }
        if (question) {
            question.showCommentInput = !question.showCommentInput;
        }
    }

    onCommentChange(questionId: string): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);
        // Prevent comment functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }
        if (question) {
            // Show comment input if comment exists and is not empty
            if (question.comment && question.comment.trim()) {
                question.showCommentInput = true;
            } else {
                // Hide comment input if comment is null or empty
                question.showCommentInput = false;
            }
        }
        
        // Trigger change detection when comment is modified
        // This ensures the submit button text updates when comments are changed
        this.cdr.detectChanges();
        
        // Trigger auto-save after 2 second delay (waits for user to stop typing)
        // This prevents saving on every keystroke
        this.triggerCommentAutoSave(questionId);
    }

    togglePhotoUpload(questionId: string): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);
        // Prevent photo functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }
        if (question) {
            if (!question.showPhotoUpload) {
                // Opening modal - save original descriptions
                this.saveOriginalPhotoDescriptions(question);
            }
            question.showPhotoUpload = !question.showPhotoUpload;
        }
    }

    saveOriginalPhotoDescriptions(question: Question): void {
        // Store original descriptions for restoration on cancel
        question.originalPhotoDescriptions = {};
        if (question.descriptionPhotos) {
            question.descriptionPhotos.forEach((descPhoto) => {
                const originalDesc = descPhoto.description || question.photoDescriptions?.[descPhoto.photoUrl] || '';
                question.originalPhotoDescriptions![descPhoto.photoUrl] = originalDesc;
            });
        } else if (question.photos && question.photoDescriptions) {
            // Legacy structure
            question.photos.forEach((photo) => {
                const originalDesc = question.photoDescriptions?.[photo] || '';
                question.originalPhotoDescriptions![photo] = originalDesc;
            });
        }
    }

    cancelPhotoUpload(questionId: string): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);
        
        if (question) {
            // Restore original descriptions
            if (question.originalPhotoDescriptions) {
                if (question.descriptionPhotos) {
                    question.descriptionPhotos.forEach((descPhoto) => {
                        const originalDesc = question.originalPhotoDescriptions![descPhoto.photoUrl] || '';
                        descPhoto.description = originalDesc || null;
                        if (!question.photoDescriptions) {
                            question.photoDescriptions = {};
                        }
                        if (originalDesc) {
                            question.photoDescriptions[descPhoto.photoUrl] = originalDesc;
                        } else {
                            delete question.photoDescriptions[descPhoto.photoUrl];
                        }
                    });
                } else if (question.photos) {
                    // Legacy structure
                    if (!question.photoDescriptions) {
                        question.photoDescriptions = {};
                    }
                    question.photos.forEach((photo) => {
                        const originalDesc = question.originalPhotoDescriptions![photo] || '';
                        if (originalDesc) {
                            question.photoDescriptions![photo] = originalDesc;
                        } else {
                            delete question.photoDescriptions![photo];
                        }
                    });
                }
                
                // Clear original descriptions
                question.originalPhotoDescriptions = {};
            }
            
            // Clear validation errors
            if (question.savedPhotoValidationErrors) {
                question.savedPhotoValidationErrors = {};
            }
            
            // Clear validation errors for selected photos
            if (question.photoValidationErrors) {
                question.photoValidationErrors = {};
            }
            
            // Clear unsaved selected photos and clean up blob URLs
            if (question.selectedPhotos && question.selectedPhotos.length > 0) {
                // Clean up blob URLs before clearing selectedPhotos
                question.selectedPhotos.forEach(selectedPhoto => {
                    const file = selectedPhoto.file;
                    if (this.photoPreviewUrlCache.has(file)) {
                        const blobUrl = this.photoPreviewUrlCache.get(file);
                        if (blobUrl) {
                            URL.revokeObjectURL(blobUrl);
                        }
                        this.photoPreviewUrlCache.delete(file);
                    }
                });
                // Clear the selected photos array
                question.selectedPhotos = [];
            }
            
            question.showPhotoUpload = false;
            this.cdr.detectChanges();
        }
    }

    onPhotoSelected(questionId: string, event: any): void {
        const files: FileList = event.target.files;
        if (!files || files.length === 0) return;

        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);

        // Prevent photo functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }

        if (!question || !this.surveyId || !currentSection?.id) {
            return;
        }

        // Initialize selectedPhotos array if it doesn't exist
        if (!question.selectedPhotos) {
            question.selectedPhotos = [];
        }

        // Add all files to selectedPhotos array (no limit)
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            if (!file.type.startsWith('image/')) {
                this.message.warning(`File ${file.name} is not an image and will be skipped`);
                continue;
            }
            question.selectedPhotos.push({
                file: file,
                description: ''
            });
        }

        event.target.value = '';
        this.cdr.detectChanges();
    }

    removeSelectedPhoto(questionId: string, index: number): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);

        // Prevent photo functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }

        if (question && question.selectedPhotos && question.selectedPhotos[index]) {
            const selectedPhoto = question.selectedPhotos[index];
            const fileToRemove = selectedPhoto.file;
            // Clean up blob URL if it exists in cache
            if (this.photoPreviewUrlCache.has(fileToRemove)) {
                const blobUrl = this.photoPreviewUrlCache.get(fileToRemove);
                if (blobUrl) {
                    URL.revokeObjectURL(blobUrl);
                }
                this.photoPreviewUrlCache.delete(fileToRemove);
            }
            question.selectedPhotos.splice(index, 1);
            this.cdr.detectChanges();
        }
    }

    updateSelectedPhotoDescription(questionId: string, index: number, description: string): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);

        // Prevent photo functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }

        if (question && question.selectedPhotos && question.selectedPhotos[index]) {
            question.selectedPhotos[index].description = description;
            
            // Clear validation error when user starts typing
            if (question.photoValidationErrors && question.photoValidationErrors[index]) {
                delete question.photoValidationErrors[index];
            }
            
            this.cdr.detectChanges();
        }
    }

    savePhotosAndDescriptions(questionId: string): void {
        // First save any new photos if there are selected photos
        if (this.hasSelectedPhotos(questionId)) {
            this.savePhotos(questionId);
        } else {
            // If no new photos, just save descriptions for existing photos
            this.savePhotoDescriptions(questionId);
        }
    }

    hasSelectedPhotos(questionId: string): boolean {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);
        return !!(question && question.selectedPhotos && question.selectedPhotos.length > 0);
    }

    savePhotoDescriptions(questionId: string): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);

        if (!question || !question.descriptionPhotos || question.descriptionPhotos.length === 0) {
            return;
        }

        // Validate all descriptions are not empty
        const photosWithoutDescriptions: string[] = [];
        question.descriptionPhotos.forEach((descPhoto) => {
            const description = descPhoto.description?.trim() || question.photoDescriptions?.[descPhoto.photoUrl]?.trim() || '';
            if (!description) {
                photosWithoutDescriptions.push(descPhoto.photoUrl);
            }
        });

        if (photosWithoutDescriptions.length > 0) {
            this.message.error('Description field is required for all photos. Please enter descriptions for all photos before saving.');
            // Mark validation errors
            if (!question.savedPhotoValidationErrors) {
                question.savedPhotoValidationErrors = {};
            }
            photosWithoutDescriptions.forEach(photoUrl => {
                question.savedPhotoValidationErrors![photoUrl] = 'Description field is required';
            });
            this.cdr.detectChanges();
            return;
        }

        // Clear validation errors
        if (question.savedPhotoValidationErrors) {
            question.savedPhotoValidationErrors = {};
        }

        // Set loading state to show loading indicator
        question.uploadingPhotos = true;
        this.cdr.detectChanges();

        // Save all descriptions
        let saveCount = 0;
        const totalDescriptions = question.descriptionPhotos.length;

        question.descriptionPhotos.forEach((descPhoto) => {
            if (descPhoto.id && descPhoto.id > 0) {
                const description = descPhoto.description?.trim() || question.photoDescriptions?.[descPhoto.photoUrl]?.trim() || '';
                if (description) {
                    this.svaService.updateDescriptionPhoto(descPhoto.id, description).subscribe({
                        next: () => {
                            saveCount++;
                            if (saveCount === totalDescriptions) {
                                question.uploadingPhotos = false;
                                this.message.success('Photo descriptions saved successfully');
                                question.showPhotoUpload = false;
                                this.cdr.detectChanges();
                            }
                        },
                        error: (error) => {
                            console.error('Failed to save photo description:', error);
                            saveCount++;
                            if (saveCount === totalDescriptions) {
                                question.uploadingPhotos = false;
                                this.message.error('Some descriptions failed to save. Please try again.');
                                this.cdr.detectChanges();
                            }
                        }
                    });
                } else {
                    saveCount++;
                    // Check if all descriptions are processed
                    if (saveCount === totalDescriptions) {
                        question.uploadingPhotos = false;
                        this.cdr.detectChanges();
                    }
                }
            } else {
                saveCount++;
                // Check if all descriptions are processed
                if (saveCount === totalDescriptions) {
                    question.uploadingPhotos = false;
                    this.cdr.detectChanges();
                }
            }
        });
    }

    savePhotos(questionId: string): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);

        // Prevent photo functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }

        if (!question || !question.selectedPhotos || question.selectedPhotos.length === 0 || !this.surveyId || !currentSection?.id) {
            return;
        }

        // Check if answerId exists (required for new API)
        if (!question.answerId) {
            this.message.error('Please save your answer first before uploading photos.');
            return;
        }

        // Validate that all photos have descriptions
        const photosWithoutDescriptions: number[] = [];
        question.selectedPhotos.forEach((selectedPhoto, index) => {
            const description = selectedPhoto.description?.trim() || '';
            if (!description) {
                photosWithoutDescriptions.push(index);
            }
        });

        // If any photos are missing descriptions, show error and don't proceed
        if (photosWithoutDescriptions.length > 0) {
            this.message.error('Description field is required for all photos. Please enter descriptions for all photos before saving.');
            // Mark validation errors for each photo without description
            if (!question.photoValidationErrors) {
                question.photoValidationErrors = {};
            }
            photosWithoutDescriptions.forEach(index => {
                question.photoValidationErrors![index] = 'Description field is required';
            });
            this.cdr.detectChanges();
            return;
        }

        // Clear any previous validation errors
        if (question.photoValidationErrors) {
            question.photoValidationErrors = {};
        }

        question.uploadingPhotos = true;
        let uploadCount = 0;
        const totalPhotos = question.selectedPhotos.length;
        // Store descriptions by photo URL for later saving
        const descriptionsByPhotoUrl: { [photoUrl: string]: string } = {};

        // Upload photos sequentially using new API
        question.selectedPhotos.forEach((selectedPhoto, index) => {
            const file = selectedPhoto.file;
            const description = selectedPhoto.description?.trim() || '';
            const answerId = typeof question.answerId === 'string' ? parseInt(question.answerId, 10) : question.answerId;
            if (!answerId || isNaN(answerId)) {
                uploadCount++;
                if (uploadCount === totalPhotos) {
                    question.uploadingPhotos = false;
                    this.cdr.detectChanges();
                }
                this.message.error('Invalid answer ID. Please save your answer first.');
                return;
            }

            this.svaService.uploadPhotoToAnswer(answerId, file).subscribe({
                next: (response) => {
                    uploadCount++;
                    
                    // Handle new response structure with descriptionPhoto
                    if (response?.data?.descriptionPhoto) {
                        const newPhoto: DescriptionPhoto = response.data.descriptionPhoto;
                        
                        // Store description by photo URL for later saving
                        if (description) {
                            descriptionsByPhotoUrl[newPhoto.photoUrl] = description;
                        }
                        
                        // Update local state
                        newPhoto.description = description || null;
                        
                        if (!question.descriptionPhotos) {
                            question.descriptionPhotos = [];
                        }
                        question.descriptionPhotos.push(newPhoto);
                        
                        // Also update legacy photos array for backward compatibility
                        if (!question.photos) {
                            question.photos = [];
                        }
                        if (!question.photos.includes(newPhoto.photoUrl)) {
                            question.photos.push(newPhoto.photoUrl);
                        }
                        
                        // Initialize photoDescriptions if not exists
                        if (!question.photoDescriptions) {
                            question.photoDescriptions = {};
                        }
                        if (description) {
                            question.photoDescriptions[newPhoto.photoUrl] = description;
                        }
                    } else if (response?.data?.photoUrl) {
                        // Fallback to legacy structure
                        const photoUrl = response.data.photoUrl;
                        if (!question.descriptionPhotos) {
                            question.descriptionPhotos = [];
                        }
                        const newPhoto: DescriptionPhoto = {
                            id: 0, // Temporary ID, will be updated when answers are reloaded
                            photoUrl: photoUrl,
                            description: description || null
                        };
                        question.descriptionPhotos.push(newPhoto);
                        
                        if (!question.photos) {
                            question.photos = [];
                        }
                        if (!question.photos.includes(photoUrl)) {
                            question.photos.push(photoUrl);
                        }
                        
                        if (!question.photoDescriptions) {
                            question.photoDescriptions = {};
                        }
                        if (description) {
                            question.photoDescriptions[photoUrl] = description;
                        }
                    }

                    // When all photos are uploaded
                    if (uploadCount === totalPhotos) {
                        // Check if any photos have invalid IDs (id: 0) - if so, reload to get valid IDs first
                        const hasInvalidPhotoIds = question.descriptionPhotos?.some(dp => !dp.id || dp.id === 0);
                        
                        if (hasInvalidPhotoIds) {
                            // Reload answers to get valid IDs, then save descriptions
                            setTimeout(() => {
                                this.reloadCurrentSectionAnswers(questionId).then(() => {
                                    // After reload, save all descriptions using stored descriptions
                                    this.saveAllPhotoDescriptions(question, questionId, totalPhotos, descriptionsByPhotoUrl);
                                });
                            }, 1000);
                        } else {
                            // All photos have valid IDs, save descriptions directly
                            this.saveAllPhotoDescriptions(question, questionId, totalPhotos, descriptionsByPhotoUrl);
                        }
                    }
                },
                error: (error) => {
                    uploadCount++;
                    if (uploadCount === totalPhotos) {
                        question.uploadingPhotos = false;
                        this.cdr.detectChanges();
                    }
                    this.message.error(`Failed to upload photo: ${error.error?.message || error.message}`);
                },
            });
        });
    }

    private saveAllPhotoDescriptions(question: Question, questionId: string, totalPhotos: number, descriptionsByPhotoUrl: { [photoUrl: string]: string }): void {
        if (!question.descriptionPhotos || question.descriptionPhotos.length === 0) {
            this.finishPhotoUpload(question, questionId, totalPhotos);
            return;
        }

        // Collect all photos with descriptions that need to be saved
        const photosToSave: Array<{ photoId: number; description: string }> = [];
        question.descriptionPhotos.forEach((descPhoto) => {
            if (descPhoto.id && descPhoto.id > 0) {
                // Use description from stored map or from descPhoto
                const description = descriptionsByPhotoUrl[descPhoto.photoUrl] || descPhoto.description;
                if (description) {
                    photosToSave.push({ photoId: descPhoto.id, description: description });
                }
            }
        });

        if (photosToSave.length === 0) {
            // No descriptions to save
            this.finishPhotoUpload(question, questionId, totalPhotos);
            return;
        }

        // Save all descriptions
        let descriptionSaveCount = 0;
        const totalDescriptions = photosToSave.length;

        photosToSave.forEach(({ photoId, description }) => {
            this.svaService.updateDescriptionPhoto(photoId, description).subscribe({
                next: () => {
                    descriptionSaveCount++;
                    if (descriptionSaveCount === totalDescriptions) {
                        this.finishPhotoUpload(question, questionId, totalPhotos);
                    }
                },
                error: (error) => {
                    console.error('Failed to save photo description:', error);
                    descriptionSaveCount++;
                    if (descriptionSaveCount === totalDescriptions) {
                        this.finishPhotoUpload(question, questionId, totalPhotos);
                    }
                }
            });
        });
    }

    private finishPhotoUpload(question: Question, questionId: string, totalPhotos: number): void {
        question.uploadingPhotos = false;
        
        // Clean up all blob URLs before clearing selectedPhotos
        if (question.selectedPhotos) {
            question.selectedPhotos.forEach(selectedPhoto => {
                const file = selectedPhoto.file;
                if (this.photoPreviewUrlCache.has(file)) {
                    const blobUrl = this.photoPreviewUrlCache.get(file);
                    if (blobUrl) {
                        URL.revokeObjectURL(blobUrl);
                    }
                    this.photoPreviewUrlCache.delete(file);
                }
            });
        }
        question.selectedPhotos = [];
        question.showPhotoUpload = false;
        this.cdr.detectChanges();
        this.message.success(`${totalPhotos} photo(s) and description(s) saved successfully`);
    }

    getPhotoFileName(photoUrl: string): string {
        if (!photoUrl) return '';
        // Extract filename from URL
        const urlParts = photoUrl.split('/');
        const fileName = urlParts[urlParts.length - 1];
        // Remove query parameters if any
        return fileName.split('?')[0];
    }

    getPhotoPreviewUrl(file: File): string {
        // Check cache first to avoid creating new blob URLs on every change detection cycle
        if (this.photoPreviewUrlCache.has(file)) {
            return this.photoPreviewUrlCache.get(file)!;
        }
        // Create blob URL and cache it
        const blobUrl = URL.createObjectURL(file);
        this.photoPreviewUrlCache.set(file, blobUrl);
        return blobUrl;
    }

    getPhotoUrl(photoKey: string): string {
        if (photoKey && (photoKey.startsWith('http://') || photoKey.startsWith('https://'))) {
            return photoKey;
        }
        const baseUrl = 'https://icgroupcorp-test-files.s3.us-west-1.amazonaws.com/';
        return baseUrl + photoKey;
    }

    deleteExistingPhoto(questionId: string, photoIndex: number): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);

        // Prevent photo functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }

        if (!question) {
            return;
        }

        // Try to use descriptionPhotos first (new structure), then fall back to photos (legacy)
        const descriptionPhotos = question.descriptionPhotos || [];
        const legacyPhotos = question.photos || [];
        
        if (descriptionPhotos.length === 0 && legacyPhotos.length === 0) {
            return;
        }

        // Determine which photo to delete
        let descriptionPhoto: DescriptionPhoto | undefined;
        let photoUrl: string | undefined;
        
        if (descriptionPhotos.length > 0 && photoIndex < descriptionPhotos.length) {
            descriptionPhoto = descriptionPhotos[photoIndex];
            photoUrl = descriptionPhoto.photoUrl;
        } else if (legacyPhotos.length > 0 && photoIndex < legacyPhotos.length) {
            photoUrl = legacyPhotos[photoIndex];
        }

        if (!photoUrl) {
            return;
        }

        // Use new API if we have descriptionPhoto ID, otherwise use legacy API
        if (descriptionPhoto && descriptionPhoto.id && photoUrl) {
            const photoIdToDelete = descriptionPhoto.id;
            this.svaService.deleteDescriptionPhoto(photoIdToDelete, photoUrl).subscribe({
                next: response => {
                    // Remove from descriptionPhotos array
                    if (question && question.descriptionPhotos) {
                        question.descriptionPhotos = question.descriptionPhotos.filter(dp => dp.id !== photoIdToDelete);
                    }
                    // Also remove from legacy photos array
                    if (question && question.photos && photoUrl) {
                        const index = question.photos.indexOf(photoUrl);
                        if (index > -1) {
                            question.photos.splice(index, 1);
                        }
                    }
                    // Remove from photoDescriptions
                    if (question && question.photoDescriptions && photoUrl) {
                        if (question.photoDescriptions[photoUrl]) {
                            delete question.photoDescriptions[photoUrl];
                        }
                    }
                    this.message.success('Photo deleted successfully');
                    this.cdr.detectChanges();
                },
                error: error => {
                    this.message.error(`Failed to delete photo: ${error.error?.message || error.message}`);
                },
            });
        } else if (photoUrl) {
            // Fallback to legacy API
            this.svaService.deletePhotoFromAnswer(this.surveyId, this.userId, currentSection.id, questionId, photoUrl).subscribe({
                next: response => {
                    if (question) {
                        if (response.data?.photos) {
                            question.photos = response.data.photos;
                        } else {
                            if (question.photos) {
                                question.photos.splice(photoIndex, 1);
                            }
                        }
                    }
                    this.message.success('Photo deleted successfully');
                    this.cdr.detectChanges();
                },
                error: error => {
                    this.message.error(`Failed to delete photo: ${error.error?.message || error.message}`);
                },
            });
        }
    }

    getPhotoCount(question: Question): number {
        // Count both saved photos and selected photos
        // Use descriptionPhotos if available (new structure), otherwise fall back to photos (legacy)
        const savedCount = question.descriptionPhotos?.length || question.photos?.length || 0;
        const selectedCount = question.selectedPhotos?.length || 0;
        return savedCount + selectedCount;
    }

    getSavedPhotoCount(question: Question): number {
        // Count only saved photos (not selected/unsaved photos)
        // Use descriptionPhotos if available (new structure), otherwise fall back to photos (legacy)
        return question.descriptionPhotos?.length || question.photos?.length || 0;
    }

    getMaxPhotos(): number {
        // Return the maximum number of photos allowed per question (frontend limit)
        return this.MAX_PHOTOS_PER_QUESTION;
    }

    onPhotoDescriptionChange(questionId: string, photoUrl: string, description: string): void {
        const currentSection = this.sections[this.currentSectionIndex];
        const question = this.findQuestionInSection(currentSection, questionId);

        // Prevent photo functionality for sub-questions
        if (question && question.parentQuestionId) {
            return;
        }

        if (!question) {
            return;
        }

        // Find the description photo by photoUrl
        const descriptionPhoto = question.descriptionPhotos?.find(dp => dp.photoUrl === photoUrl);
        
        // Update local state only - no auto-save
        if (descriptionPhoto) {
            descriptionPhoto.description = description || null;
        }
        // Also update legacy photoDescriptions for backward compatibility
        if (!question.photoDescriptions) {
            question.photoDescriptions = {};
        }
        if (description) {
            question.photoDescriptions[photoUrl] = description;
        } else {
            delete question.photoDescriptions[photoUrl];
        }
        
        // Validate description and show error if empty
        const trimmedDescription = description?.trim() || '';
        if (!trimmedDescription) {
            // Description is empty - show validation error
            if (!question.savedPhotoValidationErrors) {
                question.savedPhotoValidationErrors = {};
            }
            question.savedPhotoValidationErrors[photoUrl] = 'Description field is required';
        } else {
            // Clear validation error if description is provided
            if (question.savedPhotoValidationErrors && question.savedPhotoValidationErrors[photoUrl]) {
                delete question.savedPhotoValidationErrors[photoUrl];
            }
        }
        
        this.cdr.detectChanges();
    }


    /**
     * Reload answers for the current section to get updated photo IDs after upload
     */
    private async reloadCurrentSectionAnswers(questionId: string): Promise<void> {
        const currentSection = this.sections[this.currentSectionIndex];
        if (!currentSection) {
            return;
        }

        return new Promise((resolve, reject) => {
            // Reload answers for this section
            this.svaService.getUserAnswers(this.surveyId, this.userId, currentSection.id).subscribe({
                next: answersResponse => {
                    const existingAnswers = answersResponse.data || [];
                    const answersMap = new Map();
                    existingAnswers.forEach((ans: any) => {
                        const questionIdKey = String(ans.questionId);
                        answersMap.set(questionIdKey, ans);
                    });

                    // Update the question with new answer data (especially descriptionPhotos with valid IDs)
                    const question = this.findQuestionInSection(currentSection, questionId);
                    if (question) {
                        const questionIdKey = String(question.id);
                        const updatedAnswer = answersMap.get(questionIdKey);
                        
                        if (updatedAnswer) {
                            // Update descriptionPhotos with valid IDs from backend
                            if (updatedAnswer.descriptionPhotos && Array.isArray(updatedAnswer.descriptionPhotos)) {
                                // Preserve any locally typed descriptions
                                const localDescriptions = question.photoDescriptions || {};
                                
                                question.descriptionPhotos = updatedAnswer.descriptionPhotos.map((dp: DescriptionPhoto) => {
                                    // If we have a local description for this photo, preserve it
                                    const localDesc = localDescriptions[dp.photoUrl];
                                    return {
                                        ...dp,
                                        description: localDesc || dp.description || null
                                    };
                                });
                                
                                // Update photoDescriptions object
                                question.photoDescriptions = {};
                                if (question.descriptionPhotos) {
                                    question.descriptionPhotos.forEach((dp: DescriptionPhoto) => {
                                        if (dp.description) {
                                            question.photoDescriptions![dp.photoUrl] = dp.description;
                                        }
                                    });
                                }
                            }
                            
                            // Update answerId if it changed
                            if (updatedAnswer.id) {
                                question.answerId = updatedAnswer.id;
                            }
                        }
                    }

                    // Also reload section scores
                    this.loadSectionScores(true);
                    resolve();
                },
                error: error => {
                    console.warn('Failed to reload answers after photo upload:', error);
                    resolve(); // Resolve anyway to not block the flow
                }
            });
        });
    }


    ngOnDestroy(): void {
        // Clean up auto-save timer when component is destroyed
        if (this.autoSaveTimer) {
            clearTimeout(this.autoSaveTimer);
            this.autoSaveTimer = null;
        }
        // Clean up comment auto-save timer when component is destroyed
        if (this.commentAutoSaveTimer) {
            clearTimeout(this.commentAutoSaveTimer);
            this.commentAutoSaveTimer = null;
        }
    }
}
