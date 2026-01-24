import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { NumberHelper } from '../utilities/number.helper';
import { ActivatedRoute } from '@angular/router';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { Observable } from 'rxjs';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Messages } from '../utilities/message';
import { SertOrganizationChartService } from './sert-organization-chart.service';
import { Select } from '@ngxs/store';
import { AccountState, AccountStateModel } from '../account/account.state';
import { DisplayTerms, defaultDisplayTerms } from '../models/types/display-terms.type';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { SertOrganizationChart, SertOrganizationChartSearch } from '../models/sert-organization-chart';
import { SaveAsHelper } from '../utilities/save-as.helper';

@Component({
    templateUrl: './sert-team.component.html',
})
export class SertTeamComponent implements OnInit {
    @ViewChild('tplEditChartName') tplEditChartName!: TemplateRef<object>;

    sert: SertOrganizationChart | null = null;

    accountId = 0;
    organizationCharts: SertOrganizationChart[] = [];
    selectedChartId: number | null = null;

    @Select(AccountState) accountStateModel$!: Observable<AccountStateModel>;
    displayTerms: DisplayTerms = defaultDisplayTerms;

    // Properties for edit chart name modal
    editingChartName = '';
    private editChartNameModalRef: NzModalRef | null = null;

    get sertOrgChartShowActiveOnly(): boolean {
        return this.sert?.showActive === true ? true : false;
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private service: SertOrganizationChartService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
    }

    ngOnInit(): void {
        this.accountStateModel$.subscribe((state: AccountStateModel) => {
            this.displayTerms = state.displayTerms;
        });
        const tableSearchOC = new NzTableSearch<SertOrganizationChartSearch>(new SertOrganizationChartSearch(), 'createdDate');
        tableSearchOC.search.accountId = this.accountId;

        this.service.getAllAtOnce(tableSearchOC).subscribe((tableDataOC: NzTableData<SertOrganizationChart>) => {
            this.organizationCharts = tableDataOC.data;
            if (this.organizationCharts.length > 0) {
                this.selectedChartId = this.organizationCharts[this.organizationCharts.length - 1].id;
                this.onChartVersionChange(this.selectedChartId);
            }
        });
    }

    onChartVersionChange(chartId: number): void {
        const selectedChart = this.organizationCharts.find(chart => chart.id === chartId);
        if (selectedChart) {
            // Load the selected chart data into the current sert
            this.sert = selectedChart;
        }
    }

    createNew(): void {
        this.modalService.confirm({
            nzTitle: 'Create New Organization Chart',
            nzContent: 'This will create a new empty organization chart. Any unsaved changes will be lost. Continue?',
            nzOnOk: () => {
                // Create a new empty sert structure
                this.service
                    .create(new SertOrganizationChart({ accountId: this.accountId }))
                    .subscribe((newSert: SertOrganizationChart) => {
                        this.organizationCharts.push(newSert);
                        this.selectedChartId = newSert.id;
                        this.onChartVersionChange(newSert.id);
                    });
            },
        });
    }

    autoGenerate(): void {
        if (!this.sert) {
            this.message.error('Please select an organization chart to auto-generate.', '', { nzKey: 'key' });
            return;
        }
        this.modalService.confirm({
            nzTitle: 'Auto Generate Organization Chart',
            nzContent:
                'This will automatically generate an organization chart based on the master list. Any current assignments will be replaced. Continue?',
            nzOnOk: () => {
                if (!this.sert) {
                    return;
                }
                this.service.autoGenerateChart(this.sert.id).subscribe((sert: SertOrganizationChart) => {
                    this.sert = sert;
                    // Update the organizationCharts with the new chart
                    const index = this.organizationCharts.findIndex(chart => chart.id === sert.id);
                    if (index !== -1) {
                        this.organizationCharts[index] = sert;
                    } else {
                        this.organizationCharts.push(sert);
                    }
                    this.onChartVersionChange(sert.id);
                    this.message.success('Successfully auto-generated the organization chart.', '', {
                        nzKey: 'key',
                    });
                });
            },
        });
    }

    toggleSertOrgShowActive(): void {
        if (!this.sert) {
            return;
        }
        this.sert.showActive = !this.sert.showActive;
    }

    download(): void {
        if (!this.sert) {
            return;
        }

        this.saveChart(() => {
            this.service.downloadPdf(this.sert!.id, this.sertOrgChartShowActiveOnly).subscribe(response => {
                SaveAsHelper.pdf(response, 'Sert Organization Chart.pdf');
            });
        });
    }

    save(): void {
        this.saveChart(() => {
            this.message.success(Messages.sertTeamSaveSuccess(this.displayTerms.SERT.shortForm), '', {
                nzKey: 'key',
            });
        });
    }

    private saveChart(onSuccess?: () => void): void {
        if (!this.sert) {
            return;
        }
        this.service.update(this.sert.id, this.sert).subscribe((updatedSert: SertOrganizationChart) => {
            this.sert = updatedSert;
            // update into organizationCharts
            const index = this.organizationCharts.findIndex(chart => chart.id === updatedSert.id);
            if (index !== -1) {
                this.organizationCharts[index] = updatedSert;
            } else {
                this.organizationCharts.push(updatedSert);
            }
            this.onChartVersionChange(updatedSert.id);
            onSuccess?.();
        });
    }

    editChartName(): void {
        if (!this.sert) return;

        // Initialize the editing name with current chart name
        this.editingChartName = this.sert.name;

        this.editChartNameModalRef = this.modalService.create({
            nzTitle: 'Edit Chart Name',
            nzContent: this.tplEditChartName,
            nzFooter: [
                {
                    label: 'Cancel',
                    onClick: () => this.editChartNameModalRef?.destroy(),
                },
                {
                    label: 'Save',
                    type: 'primary',
                    disabled: () => !this.editingChartName.trim(),
                    onClick: () => this.saveChartName(),
                },
            ],
        });
    }

    private saveChartName(): void {
        if (!this.sert || !this.editingChartName.trim()) return;

        const updatedChart = { ...this.sert };
        updatedChart.name = this.editingChartName.trim();

        this.service.update(this.sert.id, updatedChart).subscribe({
            next: (savedChart: SertOrganizationChart) => {
                // Update the current chart
                this.sert = savedChart;

                // Update the chart in the organizationCharts array
                const chartIndex = this.organizationCharts.findIndex(c => c.id === savedChart.id);
                if (chartIndex !== -1) {
                    this.organizationCharts[chartIndex] = savedChart;
                }

                // Close modal and show success message
                this.editChartNameModalRef?.destroy();
                this.message.success('Chart name updated successfully', '', { nzKey: 'key' });
            },
            error: error => {
                console.error('Error updating chart name:', error);
                this.message.error('Failed to update chart name', '', { nzKey: 'key' });
            },
        });
    }
}
