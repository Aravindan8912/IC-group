import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { NumberHelper } from '../utilities/number.helper';
import { SISService } from './sis.service';
import { SISDetail } from '../models/sis-detail';
import { ISearch, NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';

class SISSearch implements ISearch {
    fieldList: { [key: string]: string } = { 
        school_name: 'School Name',
        sisSchoolId: 'School SIS ID'
    };
    field: 'school_name' | 'sisSchoolId' = 'sisSchoolId';
    value = '';
    isLetterSearch = false;
    records: 'all' = 'all';
}

@Component({
    templateUrl: './sis-list.component.html',
})
export class SISListComponent implements OnInit {
    sisDetails: SISDetail[] = [];
    tableSearch!: NzTableSearch<SISSearch>;
    tableData: NzTableData<SISDetail> = new NzTableData<SISDetail>();
    clientId: number;
    loading = false;
    visiblePasswords: Set<number> = new Set<number>();

    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private service: SISService,
        private message: NzNotificationService
    ) {
        this.clientId = NumberHelper.toNumber(this.activatedRoute.parent?.snapshot.params['clientId']) || 0;
        // No default sort so API/native order is preserved unless user sorts
        this.tableSearch = new NzTableSearch<SISSearch>(new SISSearch(), '');
    }

    ngOnInit(): void {
        this.refresh();
    }

    loadSISDetails(): void {
        this.loading = true;
        this.service.getSisDetailsByParentAccountId(this.clientId).subscribe({
            next: (data: SISDetail[]) => {
                this.sisDetails = data;
                this.loading = false;
            },
            error: (error) => {
                this.message.error('Failed to load SIS details', '');
                this.loading = false;
            },
        });
    }

    refresh(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearch.pageIndex = 1;
        }

        this.loading = true;
        this.service.getSisDetailsByParentAccountId(this.clientId).subscribe({
            next: (data: SISDetail[]) => {
                this.sisDetails = data;
                let filteredData = [...data];

                // Apply search filtering
                if (this.tableSearch.search.value) {
                    const searchValue = this.tableSearch.search.value.trim().toLowerCase();
                    const field = this.tableSearch.search.field;
                    
                    filteredData = filteredData.filter(item => {
                        const fieldValue = String(item[field as keyof SISDetail] || '').toLowerCase();
                        return fieldValue.includes(searchValue);
                    });
                }

                // Apply sorting
                if (this.tableSearch.sortField) {
                    filteredData.sort((a, b) => {
                        const field = this.tableSearch.sortField as keyof SISDetail;
                        const aVal = String(a[field] || '').toLowerCase();
                        const bVal = String(b[field] || '').toLowerCase();
                        const direction = this.tableSearch.sortDirection === 'DESC' ? -1 : 1;
                        
                        // For numeric fields
                        if (field === 'id' || field === 'accountId' || field === 'sisSchoolId') {
                            const aNum = Number(a[field]) || 0;
                            const bNum = Number(b[field]) || 0;
                            return (aNum - bNum) * direction;
                        }
                        
                        return aVal.localeCompare(bVal) * direction;
                    });
                }

                this.tableData = NzTableData.create(filteredData);
                this.loading = false;
            },
            error: (error) => {
                this.tableData = NzTableData.create([]);
                this.message.error('Failed to load SIS details', '');
                this.loading = false;
            },
        });
    }

    onSortOrderChange(sortField: string, sortOrder: string | null): void {
        this.tableSearch.setSort(sortField, sortOrder);
        this.refresh(false);
    }

    onSearchClicked(): void {
        this.refresh();
    }

    onResetClicked(): void {
        // Reset search and keep default as unsorted to preserve original order
        this.tableSearch = new NzTableSearch<SISSearch>(new SISSearch(), '');
        this.refresh();
    }

    onEditClicked(row: SISDetail): void {
        // Navigate directly to the SIS form page to edit details
        this.router.navigate(['../sis-information/create'], { 
            relativeTo: this.activatedRoute,
            queryParams: {
                accountId: row.accountId,
                sisDetailId: row.id
            }
        });
    }

    maskPassword(password: string): string {
        return password ? '•'.repeat(Math.min(password.length, 20)) : '';
    }

    togglePasswordVisibility(id: number): void {
        if (this.visiblePasswords.has(id)) {
            this.visiblePasswords.delete(id);
        } else {
            this.visiblePasswords.add(id);
        }
    }

    isPasswordVisible(id: number): boolean {
        return this.visiblePasswords.has(id);
    }

    getAccountName(accountId: number): string {
        // You might want to fetch account names if needed
        return `School ID: ${accountId}`;
    }
}

