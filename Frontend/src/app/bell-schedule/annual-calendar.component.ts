import { Component, OnInit } from '@angular/core';
import { AccountCalendarService } from './account-calendar.service';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { AccountCalendar, AccountCalendarSearch } from '../models/account-calendar';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { Assert } from '../utilities/assert';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Messages } from '../utilities/message';

interface CalendarEditItem {
    value: string;
}

@Component({
    templateUrl: './annual-calendar.component.html',
})
export class AnnualCalendarComponent implements OnInit {
    accountId!: number;
    accountCalendar: AccountCalendar | null = null;
    editingRow = -1;
    tempEditData: CalendarEditItem = { value: '' };

    get isClient(): boolean {
        return (NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0) <= 0;
    }

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: AccountCalendarService,
        private message: NzNotificationService
    ) {
        this.accountId = this.activatedRoute.snapshot.parent?.params['clientId'] || 0;
        if (this.accountId <= 0) {
            this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        }
        if (this.accountId <= 0) {
            this.accountId = 300000;
        }
    }

    ngOnInit(): void {
        this.refresh();
    }

    refresh(): void {
        const tableSearch = new NzTableSearch<AccountCalendarSearch>(new AccountCalendarSearch(), 'id');
        tableSearch.search.accountId = this.accountId;
        this.service.getAllAtOnce(tableSearch).subscribe((tableData: NzTableData<AccountCalendar>) => {
            if (Assert.isNotEmptyArray(tableData.data)) {
                this.accountCalendar = tableData.data[0];
            }
        });
    }

    schedule(): void {
        this.router.navigate(['../view'], { relativeTo: this.activatedRoute });
    }

    import(): void {
        this.router.navigate(['../calendar-import'], { relativeTo: this.activatedRoute });
    }

    editRow(index: number): void {
        if (!this.accountCalendar) return;

        const currentItem = this.accountCalendar.calendar.dates[index];
        this.tempEditData = {
            value: currentItem.value,
        };
        this.editingRow = index;
    }

    saveRow(): void {
        if (!this.accountCalendar || this.editingRow < 0) return;

        // Update only the value in the accountCalendar object - keep the original category
        this.accountCalendar.calendar.dates[this.editingRow].value = this.tempEditData.value;

        // Save the changes to the server
        this.service.save(this.accountCalendar).subscribe({
            next: result => {
                this.accountCalendar = result;
                this.message.success(Messages.calendarUpdateSuccess, '', { nzKey: 'key' });
                this.cancelEdit();
            },
            error: err => {
                this.message.error(Messages.calendarUpdateError, '', { nzKey: 'key' });
                console.error('Save error:', err);
            },
        });
    }

    cancelEdit(): void {
        this.editingRow = -1;
        this.tempEditData = { value: '' };
    }
}
