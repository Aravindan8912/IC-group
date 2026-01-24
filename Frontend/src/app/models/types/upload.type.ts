export type UploadStatusType = 'not-started' | 'in-progress' | 'cancelling' | 'completed' | 'cancelled';

export type UploadQueueStatus = { active: number; queued: number; total: number; completed: number };
