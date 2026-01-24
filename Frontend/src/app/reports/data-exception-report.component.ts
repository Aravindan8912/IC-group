import { Component, OnInit } from '@angular/core';
import { ReportService } from './report.service';
import { DataExceptionReport, DataExceptionReportRequest } from '../models/report';
import { NzTableData } from '../utilities/nz-table.adapter';
import { SaveAsHelper } from '../utilities/save-as.helper';

@Component({
    templateUrl: './data-exception-report.component.html',
})
export class DataExceptionReportComponent implements OnInit {
    request: DataExceptionReportRequest = new DataExceptionReportRequest('clientName', 'ASC');
    tableData: NzTableData<DataExceptionReport> = new NzTableData<DataExceptionReport>();
    expandSet = new Set<number>();
    Math = Math;

    get completionStatusOptions(): string[] {
        return ['all', 'complete', 'partial', 'empty'];
    }

    constructor(private service: ReportService) {}

    ngOnInit() {
        this.onResetClicked();
    }

    onSortOrderChange(sortField: any, sortOrder: string | null): void {
        this.request.setSort(sortField, sortOrder);
        this.refresh();
    }

    onStatusChange(): void {
        this.refresh();
    }

    onResetClicked(): void {
        this.request = new DataExceptionReportRequest('clientName', 'ASC');
        this.request.completionStatus = 'all';
        this.refresh();
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.request.pageIndex = 1;
        }
        this.service.dataExceptionReport(this.request).subscribe((data: NzTableData<DataExceptionReport>) => {
            this.tableData = data;
        });
    }

    exportToXlsx(): void {
        this.service.dataExceptionReportToXlsx(this.request).subscribe((data: any) => {
            SaveAsHelper.xlsx(data, 'Data-Exception-Report.xlsx');
        });
    }

    exportToPdf(): void {
        this.service.dataExceptionReportToPdf(this.request).subscribe((data: any) => {
            SaveAsHelper.pdf(data, 'Data-Exception-Report.pdf');
        });
    }

    onExpandChange(id: number, checked: boolean): void {
        if (checked) {
            this.expandSet.add(id);
        } else {
            this.expandSet.delete(id);
        }
    }

    getStatusTag(status: string): { color: string; text: string } {
        switch (status) {
            case 'complete':
                return { color: 'green', text: 'Complete' };
            case 'partial':
                return { color: 'orange', text: 'Partial' };
            case 'empty':
                return { color: 'red', text: 'Empty' };
            default:
                return { color: 'default', text: 'Unknown' };
        }
    }

    getCompletionPercentage(report: DataExceptionReport): number {
        return Math.round(report.completionPercentage);
    }
}
