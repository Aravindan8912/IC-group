import { Component, OnInit } from '@angular/core';
import { ReportService } from './report.service';
import { TrainingExceptionReport, TrainingExceptionReportRequest } from '../models/report';
import { NzTableData } from '../utilities/nz-table.adapter';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { NumberHelper } from '../utilities/number.helper';
import { ActivatedRoute } from '@angular/router';

@Component({
    templateUrl: './training-exception-report.component.html',
})
export class TrainingExceptionReportComponent implements OnInit {
    request: TrainingExceptionReportRequest = new TrainingExceptionReportRequest('clientName', 'ASC');
    tableData: NzTableData<TrainingExceptionReport> = new NzTableData<TrainingExceptionReport>();
    expandSet = new Set<number>();
    Math = Math;
    private parentAccountId: number;

    // Modal state for duplicate names
    isDuplicateModalVisible = false;
    selectedDuplicatePairs: Array<{ name1: string; name2: string; similarity: number }> = [];
    selectedTrainingName = '';

    get exceptionTypeOptions(): { value: string; label: string }[] {
        return [
            { value: 'all', label: 'All Exceptions' },
            { value: 'no-attachments', label: 'No Attachments' },
            { value: 'unmatched-participants', label: 'Unmatched Participants' },
            { value: 'profile-sync-failed', label: 'Profile Sync Failed' },
            { value: 'orphaned-participants', label: 'Orphaned Participants' },
            { value: 'duplicate-names', label: 'Duplicate Names' },
        ];
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private service: ReportService
    ) {
        this.parentAccountId = NumberHelper.toNumber(this.activatedRoute.parent?.parent?.snapshot.params['clientId']) || 0;
    }

    ngOnInit() {
        this.onResetClicked();
    }

    onSortOrderChange(sortField: any, sortOrder: string | null): void {
        this.request.setSort(sortField, sortOrder);
        this.refresh();
    }

    onExceptionTypeChange(): void {
        this.refresh();
    }

    onResetClicked(): void {
        this.request = new TrainingExceptionReportRequest('clientName', 'ASC');
        this.request.exceptionType = 'all';
        this.request.clientId = this.parentAccountId;
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.request.pageIndex = 1;
        }
        this.service.trainingExceptionReport(this.request).subscribe((data: NzTableData<TrainingExceptionReport>) => {
            this.tableData = data;
        });
    }

    exportToXlsx(): void {
        this.service.trainingExceptionReportToXlsx(this.request).subscribe((data: any) => {
            SaveAsHelper.xlsx(data, 'Training-Exception-Report.xlsx');
        });
    }

    exportToPdf(): void {
        this.service.trainingExceptionReportToPdf(this.request).subscribe((data: any) => {
            SaveAsHelper.pdf(data, 'Training-Exception-Report.pdf');
        });
    }

    onExpandChange(id: number, checked: boolean): void {
        if (checked) {
            this.expandSet.add(id);
        } else {
            this.expandSet.delete(id);
        }
    }

    getExceptionTypeTag(type: string): { color: string; text: string } {
        switch (type) {
            case 'no-attachments':
                return { color: 'red', text: 'No Attachments' };
            case 'unmatched-participant':
                return { color: 'orange', text: 'Unmatched' };
            case 'profile-sync-failed':
                return { color: 'volcano', text: 'Sync Failed' };
            case 'orphaned-participant':
                return { color: 'magenta', text: 'Orphaned' };
            case 'duplicate-names':
                return { color: 'purple', text: 'Duplicate Names' };
            default:
                return { color: 'default', text: type };
        }
    }

    getExceptionSummary(report: TrainingExceptionReport): string {
        const parts: string[] = [];
        if (report.noAttachmentsCount > 0) {
            parts.push(`${report.noAttachmentsCount} No Attachments`);
        }
        if (report.unmatchedParticipantsCount > 0) {
            parts.push(`${report.unmatchedParticipantsCount} Unmatched`);
        }
        if (report.profileSyncFailedCount > 0) {
            parts.push(`${report.profileSyncFailedCount} Sync Failed`);
        }
        if (report.orphanedParticipantsCount > 0) {
            parts.push(`${report.orphanedParticipantsCount} Orphaned`);
        }
        if (report.duplicateNamesCount > 0) {
            parts.push(`${report.duplicateNamesCount} Duplicates`);
        }
        return parts.join(', ');
    }

    getOrphanedCount(training: any): number {
        return training.orphanedParticipantsCount || 0;
    }

    getUnmatchedCount(training: any): number {
        return training.unmatchedParticipantsCount || 0;
    }

    getProfileSyncFailedCount(training: any): number {
        return training.profileSyncFailedCount || 0;
    }

    getDuplicateNamesCount(training: any): number {
        return training.duplicateNamesCount || 0;
    }

    showDuplicateNamesModal(training: any): void {
        this.selectedTrainingName = training.trainingName;
        this.selectedDuplicatePairs = training.duplicateNamePairs || [];
        this.isDuplicateModalVisible = true;
    }

    handleDuplicateModalClose(): void {
        this.isDuplicateModalVisible = false;
        this.selectedDuplicatePairs = [];
        this.selectedTrainingName = '';
    }
}
