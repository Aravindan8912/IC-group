import { Component, OnInit } from '@angular/core';
import { Report } from '../models/types/reports';
import { AdminReportList, SchoolReportList } from './report-list.helper';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    templateUrl: './report-list.component.html',
})
export class ReportListComponent implements OnInit {
    reports: Report[] = [];

    constructor(private authService: AuthService) {}
    ngOnInit() {
        this.reports = this.authService.getAccountTypeId() === AccountTypeId.ICGroup ? AdminReportList : SchoolReportList;
    }
}
