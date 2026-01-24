import { Component, OnInit } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';
import { CohortNameService } from '../shared/services/cohort-name.service';
import { CohortName } from '../models/drill-record';
import { NzTableData } from '../utilities/nz-table.adapter';
import { CohortFormComponent, CohortModalData } from './cohort-form.component';

@Component({
    templateUrl: './cohort-list.component.html',
})
export class CohortListComponent implements OnInit {
    cohorts: CohortName[] = [];

    constructor(
        private service: CohortNameService,
        private modalService: NzModalService
    ) {}

    ngOnInit(): void {
        this.refresh();
    }

    refresh(): void {
        this.service.getAllAtOnce().subscribe((tableData: NzTableData<CohortName>) => {
            this.cohorts = tableData.data;
        });
    }

    addEditCohort(cohort: CohortName | null = null): void {
        const modalRef = this.modalService.create<CohortFormComponent, CohortModalData>({
            nzTitle: cohort ? 'Edit Cohort Record' : 'Add Cohort Record',
            nzContent: CohortFormComponent,
            nzData: { cohort: cohort },
            nzFooter: null,
        });
        modalRef.afterClose.subscribe((training: CohortName | undefined) => {
            if (!training) {
                return;
            }
            this.refresh();
        });
    }
}
