import { Transform } from 'class-transformer';
import { Assert } from '../utilities/assert';
import { startOfWeek, endOfWeek, startOfMonth, endOfMonth, addMonths, startOfYear, endOfDay, addWeeks } from 'date-fns';

const today = new Date();
const lastWeekThisDay = addWeeks(new Date(), -1);
const lastMonthThisDay = addMonths(new Date(), -1);

export const presetRanges: { [key: string]: Date[] } = {
    'This Week': [startOfWeek(today), endOfWeek(today)],
    'Last Week': [startOfWeek(lastWeekThisDay), endOfWeek(lastWeekThisDay)],
    'This Month': [startOfMonth(today), endOfMonth(today)],
    'Last Month': [startOfMonth(lastMonthThisDay), endOfMonth(lastMonthThisDay)],
    'Last 3 Months': [startOfMonth(addMonths(today, -3)), endOfMonth(addMonths(today, -1))],
    'This Year': [startOfYear(today), endOfDay(today)],
};

export class BaseRequest {
    pageIndex = 1;
    pageSize = 10;
    status: 'active' | 'inactive' | 'all' = 'active';
    sortField = '';
    sortDirection: 'ASC' | 'DESC' = 'ASC';

    setSort(field: string, direction: string | undefined | null): void {
        if (!direction) {
            return;
        }
        this.sortField = field;
        this.sortDirection = direction === 'descend' ? 'DESC' : 'ASC';
    }
}

export class TrainingSessionsRequest extends BaseRequest {
    accountId: number | null = null;
    parentAccountId: number | null = null;
    completedDateRange: Date[] = [];

    get hasAccountId(): boolean {
        return Assert.isPositiveNumber(this.accountId || 0);
    }

    constructor(sortField: string, sortDirection: 'ASC' | 'DESC' = 'ASC') {
        super();
        this.sortField = sortField;
        this.sortDirection = sortDirection;
    }
}

export class TrainingSessions {
    trainingId!: number;
    accountId!: number;
    accountName!: string;
    @Transform(({ value }) => (value ? new Date(value) : null), { toClassOnly: true })
    completedDate!: Date;
    nameOfTraining!: string;
    participants!: number;
    @Transform(({ value }) => (value ? value.split(',') : []), { toClassOnly: true })
    attachments!: string[];
}

export class DrillRequest extends BaseRequest {
    accountId: number | null = null;
    parentAccountId: number | null = null;
    completedDateRange: Date[] = [];

    get hasAccountId(): boolean {
        return Assert.isPositiveNumber(this.accountId || 0);
    }

    constructor(sortField: string, sortDirection: 'ASC' | 'DESC' = 'ASC') {
        super();
        this.sortField = sortField;
        this.sortDirection = sortDirection;
    }
}

export class Drill {
    drillId!: number;
    accountId!: number;
    accountName!: string;
    @Transform(({ value }) => (value ? new Date(value) : null), { toClassOnly: true })
    completedDate!: Date;
    score!: number;
    grade!: string;
    @Transform(({ value }) => (value ? value.split(',') : []), { toClassOnly: true })
    attachments!: string[];
}

export class SafetyCommitteeRequest extends BaseRequest {
    accountId: number | null = null;
    parentAccountId: number | null = null;
    meetingDateRange: Date[] = [];

    get hasAccountId(): boolean {
        return Assert.isPositiveNumber(this.accountId || 0);
    }

    constructor(sortField: string, sortDirection: 'ASC' | 'DESC' = 'ASC') {
        super();
        this.sortField = sortField;
        this.sortDirection = sortDirection;
    }
}

export class SafetyCommittee {
    minuteId!: number;
    accountId!: number;
    accountName!: string;
    @Transform(({ value }) => (value ? new Date(value) : null), { toClassOnly: true })
    meetingDate!: Date;
    attendees!: number;
    @Transform(({ value }) => (value ? value.split(',') : []), { toClassOnly: true })
    minutes!: string[];
}

export class ParticipantsWithoutCertificateRequest extends BaseRequest {
    accountId: number | null = null;
    parentAccountId: number | null = null;
    certificateTypeId: number | null = null;

    get hasAccountId(): boolean {
        return Assert.isPositiveNumber(this.accountId || 0);
    }

    constructor(sortField: string, sortDirection: 'ASC' | 'DESC' = 'ASC') {
        super();
        this.sortField = sortField;
        this.sortDirection = sortDirection;
    }
}

export class ParticipantWithoutCertificate {
    trainingId!: number;
    trainingName!: string;
    accountId!: number;
    accountName!: string;
    @Transform(({ value }) => (value ? new Date(value) : null), { toClassOnly: true })
    completedDate!: Date;
    userId!: number;
    name!: string;
    participantName!: string;
    certificateTypeId!: number;
    certificateTypeName!: string;
    @Transform(({ value }) => (value === '1' ? true : false), { toClassOnly: true })
    noUserId?: boolean;
}

export class CertificationsWithoutTrainingRequest extends BaseRequest {
    accountId: number | null = null;
    parentAccountId: number | null = null;
    certificateTypeId: number | null = null;

    get hasAccountId(): boolean {
        return Assert.isPositiveNumber(this.accountId || 0);
    }

    constructor(sortField: string, sortDirection: 'ASC' | 'DESC' = 'ASC') {
        super();
        this.sortField = sortField;
        this.sortDirection = sortDirection;
    }
}

export class CertificationWithoutTraining {
    userId!: number;
    name!: string;
    accountId!: number;
    accountName!: string;
    certificateName!: string;
    certificateTypeId!: number;
    certificateTypeName!: string;
    @Transform(({ value }) => (value ? new Date(value) : null), { toClassOnly: true })
    dateCompleted!: Date;
    filePath!: string;
}

export class DataExceptionReportRequest extends BaseRequest {
    completionStatus: 'all' | 'complete' | 'partial' | 'empty' = 'all';

    constructor(sortField: string, sortDirection: 'ASC' | 'DESC' = 'ASC') {
        super();
        this.sortField = sortField;
        this.sortDirection = sortDirection;
    }
}

export class SchoolExceptionDetail {
    schoolId!: number;
    schoolName!: string;
    schoolInfo!: boolean;
    staff!: boolean;
    staffCount!: number;
    staffPhotoStatus!: boolean;
    staffPhotoCount!: number;
    schedules!: boolean;
    emergencyNumberStatus!: boolean;
    emergencyNumberCount!: number;
    mapStatus!: boolean;
    mapCount!: number;
    hasEvacuationMap!: boolean;
    locations!: boolean;
    locationCount!: number;
    completionPercentage!: number;
    status!: 'complete' | 'partial' | 'empty';
    missingAreas!: string[];
}

export class DataExceptionReport {
    clientId!: number;
    clientName!: string;
    totalSchools!: number;
    completeSchools!: number;
    partialSchools!: number;
    emptySchools!: number;
    completionPercentage!: number;
    overallStatus!: 'complete' | 'partial' | 'empty';
    staffPositionStatus!: boolean;
    staffPositionCount!: number;
    signalStatus!: boolean;
    signalCount!: number;
    sertRoleStatus!: boolean;
    sertRoleCount!: number;
    schools!: SchoolExceptionDetail[];
}

export class TrainingExceptionReportRequest extends BaseRequest {
    exceptionType:
        | 'all'
        | 'no-attachments'
        | 'unmatched-participants'
        | 'profile-sync-failed'
        | 'orphaned-participants'
        | 'duplicate-names' = 'all';
    clientId: number | null = null;

    constructor(sortField: string, sortDirection: 'ASC' | 'DESC' = 'ASC') {
        super();
        this.sortField = sortField;
        this.sortDirection = sortDirection;
    }
}

export class TrainingException {
    trainingId!: number;
    trainingName!: string;
    @Transform(({ value }) => (value ? new Date(value) : null), { toClassOnly: true })
    completedDate!: Date | null;
    certificationTypeId!: number | null;
    certificationTypeName!: string | null;
    totalParticipants!: number;
    totalAttachments!: number;
    participantsWithIssues!: number;
    attachmentFileNames!: string[];
    unmatchedParticipantsCount!: number;
    profileSyncFailedCount!: number;
    orphanedParticipantsCount!: number;
    duplicateNamesCount!: number;
    duplicateNamePairs?: Array<{ name1: string; name2: string; similarity: number }>;
    exceptionTypes!: string[];
}

export class TrainingExceptionReport {
    clientId!: number;
    clientName!: string;
    totalTrainings!: number;
    totalParticipants!: number;
    trainingsWithExceptions!: number;
    participantsAffected!: number;
    noAttachmentsCount!: number;
    unmatchedParticipantsCount!: number;
    profileSyncFailedCount!: number;
    orphanedParticipantsCount!: number;
    duplicateNamesCount!: number;
    trainings!: TrainingException[];
}
