import { Component, OnInit, AfterViewInit, ViewChild, ElementRef, HostListener } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { Sert } from 'src/app/models/sert';
import { SertRoleService } from 'src/app/sert/sert-role.service';
import { SertOrganizationChartService } from 'src/app/sert/sert-organization-chart.service';
import { RosterService } from 'src/app/roster/roster.service';
import { SertRole, SertRoleSearch } from 'src/app/models/sert-role';
import { AccountUser, AccountUserSearch } from 'src/app/models/account-user';
import { NzTableData, NzTableSearch } from 'src/app/utilities/nz-table.adapter';
import { Observable, mergeMap } from 'rxjs';
import { User } from 'src/app/models/user';
import { Select } from '@ngxs/store';
import { AccountState, AccountStateModel } from 'src/app/account/account.state';
import { DisplayTerms, defaultDisplayTerms } from 'src/app/models/types/display-terms.type';
import { SertGroupNames, SertUserType } from 'src/app/models/types/sert.type';
import { ChartBox, ChartGroup, SertChartRendererService } from './sert-chart-renderer.service';
import { defaultGuideSectionConfiguration } from 'src/app/models/types/guides.type';
import { SertOrganizationChart, SertOrganizationChartSearch } from 'src/app/models/sert-organization-chart';

@Component({
    selector: 'app-sert-chart-viewer',
    templateUrl: './sert-chart-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class SertChartViewerComponent extends BaseSectionViewerComponent implements OnInit, AfterViewInit {
    sertRoles: SertRole[] = [];
    roster: User[] = [];
    sert: SertOrganizationChart | null = null;
    loading = false;
    canvasHeight = 800; // Default height, will be calculated dynamically
    chartBoxes: ChartBox[] = [];
    chartGroups: ChartGroup[] = [];

    @ViewChild('sertCanvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;
    private ctx!: CanvasRenderingContext2D;

    @Select(AccountState) accountStateModel$!: Observable<AccountStateModel>;
    displayTerms: DisplayTerms = defaultDisplayTerms;

    constructor(
        private sertOrganizationChartService: SertOrganizationChartService,
        private sertRoleService: SertRoleService,
        private rosterService: RosterService,
        private chartRenderer: SertChartRendererService
    ) {
        super();
    }

    ngOnInit(): void {
        this.accountStateModel$.subscribe((state: AccountStateModel) => {
            this.displayTerms = state.displayTerms;
        });
        this.loadSertChart();

        if (!this.guideConfiguration) {
            this.guideConfiguration = defaultGuideSectionConfiguration;
        }
    }

    ngAfterViewInit(): void {
        if (this.sert) {
            this.prepareCanvas();
        }
    }

    @HostListener('window:resize')
    onResize(): void {
        if (this.sert) {
            this.prepareCanvas();
        }
    }

    loadSertChart(): void {
        if (!this.guide?.accountId) {
            return;
        }

        this.loading = true;
        const tableSearchSR = new NzTableSearch<SertRoleSearch>(new SertRoleSearch(), 'name');
        tableSearchSR.search.accountId = this.guide.accountId;
        const tableSearchR = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');
        tableSearchR.search.accountId = this.guide.accountId;

        const tableSearchOC = new NzTableSearch<SertOrganizationChartSearch>(new SertOrganizationChartSearch(), 'createdDate', 'DESC');
        tableSearchOC.search.accountId = this.guide.accountId;

        this.sertRoleService
            .getAllAtOnce(tableSearchSR)
            .pipe(
                mergeMap((tableDataSR: NzTableData<SertRole>) => {
                    this.sertRoles = tableDataSR.data;
                    return this.rosterService.getAllAtOnce(tableSearchR);
                }),
                mergeMap((tableDataR: NzTableData<AccountUser>) => {
                    this.roster = tableDataR.data.map(au => au.user);
                    return this.sertOrganizationChartService.getAllAtOnce(tableSearchOC);
                })
            )
            .subscribe({
                next: (sert: NzTableData<SertOrganizationChart>) => {
                    this.sert = sert.data.length > 0 ? sert.data[0] : null;
                    this.loading = false;

                    // Need to wait for the view to be ready
                    setTimeout(() => {
                        this.prepareCanvas();
                    });
                },
                error: () => {
                    this.loading = false;
                },
            });
    }

    getDisplayName(userId: number | null): string {
        return (userId && this.roster.find(u => u.id === userId)?.name) || 'TBD';
    }

    getSertRoleName(sertUser: SertUserType): string {
        return this.sertRoles.find(sr => sr.id === sertUser.roleId)?.name || '';
    }

    getGroupNameFormatted(groupName: SertGroupNames): string {
        return this.chartRenderer.getGroupNameFormatted(groupName);
    }

    getGroupColor(groupName: SertGroupNames): string {
        return this.chartRenderer.getGroupColor(groupName);
    }

    private prepareCanvas(): void {
        if (!this.canvasRef || !this.sert) return;

        const canvas = this.canvasRef.nativeElement;
        this.ctx = canvas.getContext('2d')!;

        // Set canvas width based on screen size
        // On small screens (< 1024px), use fixed minimum width for horizontal scrolling
        // On large screens, match parent container width
        const isSmallScreen = window.innerWidth < 1024; // lg breakpoint
        const minCanvasWidth = 1000;
        const parentWidth = canvas.parentElement?.clientWidth || 800;

        canvas.width = isSmallScreen ? Math.max(minCanvasWidth, parentWidth) : parentWidth;

        // Calculate chart elements
        const result = this.chartRenderer.calculateChartLayout(
            canvas.width,
            this.sert.sertData,
            {},
            (user: SertUserType) => this.getSertRoleName(user),
            (userId: number | null) => this.getDisplayName(userId)
        );

        this.chartBoxes = result.chartBoxes;
        this.chartGroups = result.chartGroups;
        this.canvasHeight = result.canvasHeight;

        canvas.height = this.canvasHeight;

        // Need to redraw after height change
        setTimeout(() => {
            this.renderChart();
        });
    }

    private renderChart(): void {
        if (!this.ctx || !this.sert) return;

        this.chartRenderer.renderToCanvas(
            this.ctx,
            this.chartBoxes,
            this.chartGroups,
            this.canvasRef.nativeElement.width,
            this.canvasHeight
        );
    }
}
