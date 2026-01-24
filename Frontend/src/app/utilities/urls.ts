import { environment } from 'src/environments/environment';

const basePath = environment.baseUrl;

export const BasePath = basePath,
    AuthUrls = {
        login: `${basePath}/auth/login`,
        refreshTokens: `${basePath}/auth/refresh-tokens`,
        forgotPassword: `${basePath}/auth/forgot-password`,
        resetPassword: `${basePath}/auth/reset-password`,
        listAccounts: `${basePath}/auth/list-accounts`,
        switchAccount: `${basePath}/auth/switch-account`,
        impersonateUser: `${basePath}/auth/impersonate`,
        logoutImpersonate: `${basePath}/auth/logout-impersonate`,
        changePassword: `${basePath}/auth/change-password`,
        openedxLogin: `${basePath}/auth/openedx-login`,
        verifyToken: `${basePath}/auth/openedx-verify`,
    },
    SharedUrls = {
        states: `${basePath}/states`,
        laws: `${basePath}/laws`,
        uploadLawFile: `${basePath}/laws/upload-law-file`,
        deleteLawFile: `${basePath}/laws/delete-law-file`,
        getLawFile: `${basePath}/laws/get-law-file`,
        resources: `${basePath}/resources`,
        roles: `${basePath}/roles`,
        staffTypes: `${basePath}/staff-types`,
        staffPositions: `${basePath}/staff-positions`,
        certificationTypes: `${basePath}/certification-types`,
        mapTypes: `${basePath}/map-types`,
        drillTypes: `${basePath}/drill-types`,
        cohortNames: `${basePath}/cohort-names`,
    },
    ICGroupTeamUrls = {
        base: `${basePath}/icgroup-team`,
    },
    AccountUrls = {
        base: `${basePath}/account`,
        clientAccountNames: `${basePath}/account/client-account-names`,
        uploadAddressPhoto: `${basePath}/account/upload-address-photo`,
        deleteAddressPhoto: `${basePath}/account/delete-address-photo`,
        uploadContractPdf: (accountId: number) => `${basePath}/account/${accountId}/upload-contract-pdf`,
        getContractPdf: (accountId: number) => `${basePath}/account/${accountId}/contract-pdf`,
        deleteContractPdf: (accountId: number) => `${basePath}/account/${accountId}/contract-pdf`,
        updateStatus: `${basePath}/account/update-status`,
        updateDisplayTerms: `${basePath}/account/update-display-terms`,
    },
    UserUrls = {
        base: `${basePath}/users`,
    },
    RosterUrls = {
        base: `${basePath}/roster`,
        uploadCertification: `${basePath}/roster/upload-certification`,
        getCertification: `${basePath}/roster/get-certification`,
        deleteCertification: `${basePath}/roster/delete-certification`,
    },
    UserPhotosUrls = {
        base: `${basePath}/user-photos`,
        upload: `${basePath}/user-photos/upload`,
        uploadAvatar: `${basePath}/user-photos/upload-avatar`,
    },
    SafetyCommitteeMinuteUrls = {
        base: `${basePath}/safety-committee-minutes`,
        uploadMinute: `${basePath}/safety-committee-minutes/upload-minute`,
        getMinute: `${basePath}/safety-committee-minutes/get-minute`,
        deleteMinute: `${basePath}/safety-committee-minutes/delete-minute`,
    },
    DrillRecordUrls = {
        base: `${basePath}/drill-records`,
        uploadAtachment: `${basePath}/drill-records/upload-attachment`,
        getAttachment: `${basePath}/drill-records/get-attachment`,
        deleteAtachment: `${basePath}/drill-records/delete-attachment`,
    },
    BellScheduleUrls = {
        base: `${basePath}/bell-schedules`,
    },
    AccountCalendarUrls = {
        base: `${basePath}/account-calendar`,
    },
    EmergencyNumberUrls = {
        base: `${basePath}/emergency-numbers`,
    },
    SignalUrls = {
        base: `${basePath}/signals`,
    },
    SertRoleUrls = {
        base: `${basePath}/sert-roles`,
    },
    SertUrls = {
        base: `${basePath}/sert`,
    },
    SertOrganizationChartUrls = {
        base: `${basePath}/sert-organization-chart`,
    },
    StaffRoleUrls = {
        base: `${basePath}/staff-roles`,
    },
    MapUrls = {
        base: `${basePath}/maps`,
        uploadMap: `${basePath}/maps/upload-map`,
        uploadMapAndSave: `${basePath}/maps/upload-map-and-save`,
        getMap: `${basePath}/maps/get-map`,
        getMapBlob: `${basePath}/maps/get-map-blob`,
        deleteMap: `${basePath}/maps/delete-map`,
        updateMapTypes: `${basePath}/maps/update-map-types`,
    },
    TrainingUrls = {
        base: `${basePath}/trainings`,
        associateParticipants: `${basePath}/trainings/associate-participants`,
        uploadAtachment: `${basePath}/trainings/upload-attachment`,
        getAttachment: `${basePath}/trainings/get-attachment`,
        deleteAtachment: `${basePath}/trainings/delete-attachment`,
    },
    ReportUrls = {
        trainingSessions: `${basePath}/reports/training-sessions`,
        drills: `${basePath}/reports/drills`,
        safetyCommittee: `${basePath}/reports/safety-committee`,
        participantsWithoutCertificate: `${basePath}/reports/participants-without-certificate`,
        certificationsWithoutTraining: `${basePath}/reports/certifications-without-training`,
        dataExceptionReport: `${basePath}/reports/data-exception-report`,
        trainingExceptionReport: `${basePath}/reports/training-exception-report`,
    },
    SafetyStarUrls = {
        base: `${basePath}/safety-star`,
    },
    GuideUrls = {
        base: `${basePath}/guides`,
        guideTemplate: `${basePath}/guides/templates`,
        guideSectionTemplate: `${basePath}/guides/section-templates`,
        guideSectionTemplateWithCustomizedNames: (id: number, accountId: number) =>
            `${basePath}/guides/section-template/${id}/${accountId}/with-customized-names`,
        download: `${basePath}/guides/download`,
        downloadAllPosters: `${basePath}/guides/download-all-posters`,
        uploadImage: `${basePath}/guides/upload-image`,
        deleteImage: `${basePath}/guides/delete-image`,
        getImage: `${basePath}/guides/get-image`,
    },
    PremadeGuideUrls = {
        base: `${basePath}/premade-guides`,
        uploadFile: `${basePath}/premade-guides/upload-file`,
        downloadFile: `${basePath}/premade-guides/download-file`,
        deleteFile: `${basePath}/premade-guides/delete-file`,
    },
    EmergencyEventUrls = {
        base: `${basePath}/emergency-events`,
        inviteGuest: (eventId: number) => `${basePath}/emergency-events/${eventId}/invite-guest`,
    },
    SiteStatusReportUrls = {
        base: `${basePath}/site-status-reports`,
    },
    IncidentCharacteristicsUrls = {
        base: `${basePath}/incident-characteristics`,
    },
    EventUpdateReportUrls = {
        base: `${basePath}/event-update-reports`,
    },
    DamageAssessmentReportUrls = {
        base: `${basePath}/damage-assessment-reports`,
    },
    EmergencyResourceRequestUrls = {
        base: `${basePath}/emergency-resource-requests`,
    },
    GuestUrls = {
        base: `${basePath}/guest`,
        getEventByJoinCode: (joinCode: string) => `${basePath}/guest/emergency-events/join/${joinCode}`,
        joinAsGuest: (joinCode: string) => `${basePath}/guest/emergency-events/join/${joinCode}`,
    },
    EmergencyEventLogUrls = {
        base: `${basePath}/emergency-event-logs`,
    },
    LocationUrls = {
        base: `${basePath}/locations`,

    },
    PlanUrls = {
        base: `${basePath}/plan`,
    },
    SubscriptionUrls = {
        base: `${basePath}/subscription`,
        clientAccountNames: `${basePath}/subscription/client-account-names`,
        plans: `${basePath}/subscription/plans`,
        paymentMethods: `${basePath}/subscription/payment-methods`,
        update: (id: number) => `${basePath}/subscription/${id}`,
    },
    InvoiceUrls = {
        base: `${basePath}/invoice`,
        uploadContractPdf: `${basePath}/invoice/upload-contract-pdf`,
    },
    PaymentUrls = {
        base: `${basePath}/payment`,
    },
    BillComUrls = {
        base: `${basePath}/billcom/sync-logs`,
    },
    SISUrls = {
        base: `${basePath}/sis-detail`,
    }
    
