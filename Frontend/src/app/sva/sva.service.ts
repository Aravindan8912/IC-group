import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface SurveySection {
    id: string;
    name: string;
    score: number;
    maxScore: number;
    status: string;
    section: number;
    sectionCatalogId: string;
    surveyId: string;
    schoolId?: string;
    version: string;
    createdBy: string;
    createdDate: string;
    totalQuestions?: number;
    answeredQuestions?: number;
    answers?: any[];
}

export interface SurveyStats {
    totalSections: number;
    completedSections: number;
    totalQuestions: number;
    answeredQuestions: number;
    overallScore: number;
    maxScore: number;
}

export interface Survey {
    id: string;
    name: string;
    schoolName: string;
    schoolId: string;
    status: string;
    createdDate: string;
    createdBy: string;
    createdByName?: string;
    customStartTime?: string;
    customEndTime?: string;
    enrollment?: number;
    staff?: number;
    schoolAge?: number;
    numberOfSecurityPersonnel?: number;
    yearsOfPrincipal?: number;
    teamLeader?: string;
    teamMembers?: string;
    telephone?: string;
    schoolAddress1?: string;
    schoolAddress2?: string;
    schoolExtension?: string;
    schoolHours?: string;
    principalId?: string;
    principalName?: string;
    clientName?: string;
    clientId?: string;
    updatedBy?: string;
    updatedByName?: string;
    updatedDate?: string;
    active: boolean;
    photos: string[];
    sections?: SurveySection[];
    stats?: SurveyStats;
}

export interface SurveyCatalog {
    id: string;
    name: string;
    description?: string;
    version?: string;
    active: boolean;
    createdAt?: string;
    createdBy?: string;
    sections?: string[];
}

export interface CreateSurveyDto {
    name?: string;
    schoolName?: string;
    enrollment?: number;
    staff?: number;
    schoolAge?: number;
    numberOfSecurityPersonnel?: number;
    yearsOfPrincipal?: number;
    teamLeader?: string;
    teamMembers?: string;
    telephone?: string;
    schoolAddress1?: string;
    schoolAddress2?: string;
    schoolExtension?: string;
    schoolHours?: string;
    principalId?: string;
    customStartTime?: string;
    customEndTime?: string;
    createdby: string;
    catalogId?: string;
}

@Injectable({
    providedIn: 'root',
})
export class SvaService {
    private apiUrl = environment.baseUrl;

    constructor(private http: HttpClient) {}

    getSurveysBySchool(schoolId: string): Observable<{ success: boolean; data: Survey[]; message: string }> {
        return this.http.get<{ success: boolean; data: Survey[]; message: string }>(`${this.apiUrl}/schools/${schoolId}/surveys`);
    }

    getSurveysBySchoolAndPrincipal(
        schoolId: string,
        principalId: string
    ): Observable<{ success: boolean; data: Survey[]; message: string }> {
        return this.http.get<{ success: boolean; data: Survey[]; message: string }>(
            `${this.apiUrl}/schools/${schoolId}/principals/${principalId}/surveys`
        );
    }

    getSurveysByDistrict(districtId: string): Observable<{ success: boolean; data: Survey[]; message: string }> {
        return this.http.get<{ success: boolean; data: Survey[]; message: string }>(`${this.apiUrl}/district/${districtId}/surveys`);
    }

    getSurveyById(surveyId: string): Observable<{ success: boolean; data: Survey; message: string }> {
        return this.http.get<{ success: boolean; data: Survey; message: string }>(`${this.apiUrl}/surveys/${surveyId}`);
    }

    createSurveyWithCatalog(
        schoolId: string,
        catalogId: string,
        surveyData: CreateSurveyDto
    ): Observable<{ success: boolean; data: Survey; message: string }> {
        return this.http.post<{ success: boolean; data: Survey; message: string }>(
            `${this.apiUrl}/schools/${schoolId}/${catalogId}/create`,
            surveyData
        );
    }

    createSurveyWithPrincipal(
        schoolId: string,
        principalId: string,
        catalogId: string,
        surveyData: CreateSurveyDto,
        photos?: File[]
    ): Observable<{ success: boolean; data: Survey; message: string }> {
        // Photos are now uploaded separately using uploadPhotoToSurvey endpoint
        // Send JSON instead of FormData since we're not sending photos anymore
        return this.http.post<{ success: boolean; data: Survey; message: string }>(
            `${this.apiUrl}/schools/${schoolId}/principals/${principalId}/${catalogId}/create`,
            surveyData,
            {
                headers: {
                    'Content-Type': 'application/json'
                }
            }
        );
    }

    uploadPhotoToSurvey(
        surveyId: string,
        photo: File
    ): Observable<{ success: boolean; data: { photoUrl: string; allPhotos: string[]; survey: Survey }; message: string }> {
        const formData = new FormData();
        formData.append('photo', photo);

        return this.http.post<{ success: boolean; data: { photoUrl: string; allPhotos: string[]; survey: Survey }; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/upload-photo`,
            formData
        );
    }

    // Get survey overview with scores and details
    getSurveyOverview(
        surveyId: string,
        userId: string
    ): Observable<{ success: boolean; data: { survey: Survey; sectionScores: any[] }; message: string }> {
        return this.http.get<{ success: boolean; data: { survey: Survey; sectionScores: any[] }; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/overview`
        );
    }

    // Update survey answer
    updateSurveyAnswer(
        answerId: string,
        updateData: { answer?: string | null; answerValue?: number; comment?: string; photos?: string[]; sectionStatus?: string; surveyId?: string }
    ): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.patch<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/answers/${answerId}`,
            updateData
        );
    }

    // Save survey answer
    saveSurveyAnswer(
        surveyId: string,
        sectionId: string,
        questionId: string,
        answerData: { answer: string; comment?: string; photos?: string[] | File[] },
        userId?: string
    ): Observable<{ success: boolean; data: any; message: string }> {
        const convertedAnswerData: { answer: string; comment?: string; photos?: File[] } = {
            answer: answerData.answer,
            comment: answerData.comment,
        };

        if (answerData.photos && answerData.photos.length > 0 && answerData.photos[0] instanceof File) {
            convertedAnswerData.photos = answerData.photos as File[];
        }

        return this.http.post<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/sections/${sectionId}/questions/${questionId}/answers`,
            convertedAnswerData
        );
    }

    // Submit survey
    submitSurvey(surveyId: string): Observable<{ success: boolean; message: string }> {
        return this.http.post<{ success: boolean; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/submit`,
            {}
        );
    }

    createSurveyWithClientAndPrincipal(
        clientId: string,
        schoolId: string,
        principalId: string,
        catalogId: string,
        surveyData: CreateSurveyDto
    ): Observable<{ success: boolean; data: Survey; message: string }> {
        return this.http.post<{ success: boolean; data: Survey; message: string }>(
            `${this.apiUrl}/clients/${clientId}/schools/${schoolId}/principals/${principalId}/surveys/create`,
            surveyData
        );
    }

    getSurveyCatalogs(): Observable<{ success: boolean; data: SurveyCatalog[]; message: string }> {
        return this.http.get<{ success: boolean; data: SurveyCatalog[]; message: string }>(`${this.apiUrl}/catalog/surveys`);
    }

    updateSurvey(
        surveyId: string,
        surveyData: Partial<CreateSurveyDto>,
        photos?: File[]
    ): Observable<{ success: boolean; data: Survey; message: string }> {
        const formData = new FormData();
        
        // Convert all survey data to form data
        Object.entries(surveyData).forEach(([key, value]) => {
            if (value === null || value === undefined) {
                return; // Skip null/undefined values
            }
            
            // Check for Date objects first using Object.prototype.toString
            const dateValue = new Date(value as string | number | Date);
            if (!isNaN(dateValue.getTime())) {
                formData.append(key, dateValue.toISOString());
            } 
            // Check for plain objects (not arrays or null)
            else if (typeof value === 'object' && !Array.isArray(value)) {
                formData.append(key, JSON.stringify(value));
            } 
            // Handle all other types
            else {
                formData.append(key, String(value));
            }
        });

        // Add all photos if available
        if (photos && photos.length > 0) {
            photos.forEach((photo, index) => {
                formData.append('photos', photo);
            });
        }

        return this.http.patch<{ success: boolean; data: Survey; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}`,
            formData
        );
    }

    deletePhotoFromSurvey(surveyId: string, imageUrl: string): Observable<{ success: boolean; data: Survey; message: string }> {
        return this.http.request<{ success: boolean; data: Survey; message: string }>(
            'DELETE',
            `${this.apiUrl}/surveys/${surveyId}/photos`,
            {
                body: { imageUrl },
            }
        );
    }

    // New API: Delete description photo by ID
    deleteDescriptionPhoto(
        descriptionPhotoId: number,
        imageUrl: string
    ): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.request<{ success: boolean; data: any; message: string }>(
            'DELETE',
            `${this.apiUrl}/description-photos/${descriptionPhotoId}`,
            {
                body: { imageUrl },
            }
        );
    }

    // New API: Update description for a description photo
    updateDescriptionPhoto(
        descriptionPhotoId: number,
        description: string
    ): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.patch<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/description-photos/${descriptionPhotoId}/description`,
            { description }
        );
    }

    // Legacy method - kept for backward compatibility but will be deprecated
    deletePhotoFromAnswer(
        surveyId: string,
        userId: string,
        sectionCatalogId: string,
        questionId: string,
        imageUrl: string
    ): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.request<{ success: boolean; data: any; message: string }>(
            'DELETE',
            `${this.apiUrl}/surveys/${surveyId}/users/${userId}/sections/${sectionCatalogId}/questions/${questionId}/photos`,
            {
                body: { imageUrl },
            }
        );
    }

    deleteSurvey(surveyId: string): Observable<{ success: boolean; message: string }> {
        return this.http.delete<{ success: boolean; message: string }>(`${this.apiUrl}/surveys/${surveyId}`);
    }

    getSectionsBySurveyCatalog(surveyCatalogId: string): Observable<{ success: boolean; data: any[]; message: string }> {
        return this.http.get<{ success: boolean; data: any[]; message: string }>(
            `${this.apiUrl}/catalog/surveys/${surveyCatalogId}/sections`
        );
    }

    getQuestionsBySectionCatalog(sectionCatalogId: string): Observable<{ success: boolean; data: any[]; message: string }> {
        return this.http.get<{ success: boolean; data: any[]; message: string }>(
            `${this.apiUrl}/catalog/sections/${sectionCatalogId}/questions`
        );
    }

    getSectionsBySurvey(surveyId: string, userId?: string): Observable<{ success: boolean; data: any[]; message: string }> {
        const url = userId ? `${this.apiUrl}/surveys/${surveyId}/sections?userId=${userId}` : `${this.apiUrl}/surveys/${surveyId}/sections`;
        return this.http.get<{ success: boolean; data: any[]; message: string }>(url);
    }

    getSectionsWithQuestions(surveyId: string): Observable<{ success: boolean; surveyType: string; data: any[]; message: string }> {
        return this.http.get<{ success: boolean; surveyType: string; data: any[]; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/sections-with-questions`
        );
    }

    getSurveyQuestions(surveyId: string, sectionCatalogId?: string): Observable<{ success: boolean; data: any[]; message: string }> {
        const url = sectionCatalogId
            ? `${this.apiUrl}/surveys/${surveyId}/questions?sectionCatalogId=${sectionCatalogId}`
            : `${this.apiUrl}/surveys/${surveyId}/questions`;
        return this.http.get<{ success: boolean; data: any[]; message: string }>(url);
    }

    getSectionQuestions(sectionCatalogId: string, surveyId?: string): Observable<{ success: boolean; data: any[]; message: string }> {
        if (surveyId) {
            return this.getSurveyQuestions(surveyId, sectionCatalogId);
        }
        return this.http.get<{ success: boolean; data: any[]; message: string }>(
            `${this.apiUrl}/catalog/sections/${sectionCatalogId}/questions`
        );
    }
    getQuestion(surveyId: string, sectionId: string, questionId: string): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.get<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/survey/${surveyId}/section/${sectionId}/question/${questionId}`
        );
    }

    saveAnswer(
        surveyId: string,
        sectionCatalogId: string,
        questionId: string,
        answerData: { answer: string | null; comment?: string; sectionStatus?: string },
        userId?: string
    ): Observable<{ success: boolean; data: any; message: string }> {
       
        const finalUserId = userId || this.getUserIdFromStorage();

        // Send JSON body instead of FormData since we no longer handle file uploads here
        const body: { answer: string; comment?: string; sectionStatus?: string } = {
            // Handle null answer: send empty string
            answer: answerData.answer === null ? '' : answerData.answer,
        };

        // Include comment if it's defined (including empty string to clear it)
        if (answerData.comment !== undefined) {
            body.comment = answerData.comment;
        }

        // Include sectionStatus if provided (especially when unselecting options to mark section as IN_PROGRESS)
        if (answerData.sectionStatus !== undefined) {
            body.sectionStatus = answerData.sectionStatus;
        }

        return this.http.post<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/users/${finalUserId}/sections/${sectionCatalogId}/questions/${questionId}/save-answer`,
            body
        );
    }

    // New API: Upload photo to answer (creates description photo)
    uploadPhotoToAnswer(
        answerId: number,
        photo: File
    ): Observable<{ success: boolean; data: any; message: string }> {
        const formData = new FormData();
        formData.append('photo', photo);

        return this.http.post<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/answers/${answerId}/upload-photo`,
            formData
        );
    }

    // Legacy method - kept for backward compatibility but will be deprecated
    uploadPhoto(
        surveyId: string,
        sectionCatalogId: string,
        questionId: string,
        photo: File,
        userId?: string
    ): Observable<{ success: boolean; data: any; message: string }> {
        const finalUserId = userId || this.getUserIdFromStorage();

        const formData = new FormData();
        formData.append('photo', photo);

        return this.http.post<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/users/${finalUserId}/sections/${sectionCatalogId}/questions/${questionId}/upload-photo`,
            formData
        );
    }

    private getUserIdFromStorage(): string {
        try {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            return user.id || user.userId || 'anonymous-user';
        } catch (error) {
            
            return 'anonymous-user';
        }
    }

    
    getSectionScores(surveyId: string, userId: string): Observable<{ success: boolean; data: any[]; message: string }> {
        return this.http.get<{ success: boolean; data: any[]; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/users/${userId}/section-scores`
        );
    }

    
    getOverallScore(surveyId: string, userId: string): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.get<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/users/${userId}/overall-score`
        );
    }

    getSurveyProgress(surveyId: string, userId: string): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.get<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/users/${userId}/progress`
        );
    }

    getUserAnswers(
        surveyId: string,
        userId: string,
        sectionCatalogId?: string
    ): Observable<{ success: boolean; data: any[]; message: string }> {
        const url = sectionCatalogId
            ? `${this.apiUrl}/surveys/${surveyId}/users/${userId}/answers?sectionCatalogId=${sectionCatalogId}`
            : `${this.apiUrl}/surveys/${surveyId}/users/${userId}/answers`;
        return this.http.get<{ success: boolean; data: any[]; message: string }>(url);
    }

    recalculateSectionScore(
        surveyId: string,
        userId: string,
        sectionCatalogId: string
    ): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.post<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/users/${userId}/sections/${sectionCatalogId}/recalculate`,
            {}
        );
    }

    recalculateOverallScore(surveyId: string, userId: string): Observable<{ success: boolean; data: any; message: string }> {
        return this.http.post<{ success: boolean; data: any; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/users/${userId}/recalculate`,
            {}
        );
    }

    getSurveyDetailsWithScores(
        surveyId: string,
        userId: string
    ): Observable<{ success: boolean; data: { survey: Survey; sectionScores: any[] }; message: string }> {
        return this.http.get<{ success: boolean; data: { survey: Survey; sectionScores: any[] }; message: string }>(
            `${this.apiUrl}/surveys/${surveyId}/overview`
        );
    }

    downloadReport(surveyId: string): Observable<Blob> {
        return this.http.get(`${this.apiUrl}/surveys/${surveyId}/download-report`, { responseType: 'blob' });
    }

}


