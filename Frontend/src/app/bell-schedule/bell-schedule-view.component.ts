import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NzTableSearch, NzTableData } from '../utilities/nz-table.adapter';
import { NumberHelper } from '../utilities/number.helper';
import { BellScheduleService } from './bell-schedule.service';
import { BellScheduleSearch, BellSchedule } from '../models/bell-schedule';

@Component({
    templateUrl: './bell-schedule-view.component.html',
})
export class BellScheduleViewComponent implements OnInit {
    tableSearch: NzTableSearch<BellScheduleSearch> = new NzTableSearch<BellScheduleSearch>(new BellScheduleSearch(), 'id');
    tableData: NzTableData<BellSchedule> = new NzTableData<BellSchedule>();
    accountId!: number;

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: BellScheduleService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.tableSearch.search.accountId = this.accountId;
    }

    ngOnInit(): void {
        this.refresh();
    }

    refresh(): void {
        this.service.getAllAtOnce(this.tableSearch).subscribe((tableData: NzTableData<BellSchedule>) => {
            this.tableData = tableData;
        });
    }

    calendar(): void {
        this.router.navigate(['../calendar'], { relativeTo: this.activatedRoute });
    }
}
