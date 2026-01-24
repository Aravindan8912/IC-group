import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SchoolComponent } from './school.component';
import { SchoolAuthGuard } from './school-auth.guard';
import { AccountComponent } from '../account/account.component';
import { AccountEditComponent } from '../account/account-edit.component';
import { RosterComponent } from '../roster/roster.component';
import { AccountViewComponent } from '../account/account-view.component';
import { RosterListComponent } from '../roster/roster-list.component';
import { RosterAddComponent } from '../roster/roster-add.component';
import { RosterEditComponent } from '../roster/roster-edit.component';
import { SafetyCommitteeComponent } from '../safety-committee/safety-committee.component';
import { SafetyCommitteeMinutesListComponent } from '../safety-committee/safety-committee-minutes-list.component';
import { DrillsComponent } from '../drills/drills.component';
import { DrillRecordsListComponent } from '../drills/drill-record-list.component';
import { RosterImportComponent } from '../roster/roster-import.component';
import { SchoolBreadCrumbResolver, schoolPortalInitAccountTree } from './school.resolve';
import { RosterViewComponent } from '../roster/roster-view.component';
import { BellScheduleComponent } from '../bell-schedule/bell-schedule.component';
import { BellScheduleEditComponent } from '../bell-schedule/bell-schedule-edit.component';
import { BellScheduleViewComponent } from '../bell-schedule/bell-schedule-view.component';
import { ClientResolver } from '../clients/client.resolver';
import { ClientContainerComponent } from '../clients/client-container.component';
import { SchoolAccountIdResolver, SchoolResolver } from '../account/school.resolver';
import { SchoolInfoContainerComponent } from '../account/school-info-container.component';
import { RosterPhotosComponent } from '../roster/roster-photos.component';
import { AnnualCalendarComponent } from '../bell-schedule/annual-calendar.component';
import { SertMasterListComponent } from '../sert/sert-master-list.component';
import { SertComponent } from '../sert/sert.component';
import { UsMapComponent } from '../shared/components/us-map.component';
import { TrainingsListComponent } from '../training/training-list.component';
import { TrainingComponent } from '../training/training.component';
import { MapsComponent } from '../maps/maps.component';
import { MapsListComponent } from '../maps/map-list.component';
import { ChangePasswordComponent } from '../profile/change-password.component';
import { ProfileComponent } from '../profile/profile.component';
import { AccountHomeComponent } from '../account/account-home.component';
import { SchoolContainerComponent } from './school-container.component';
import { SertTeamComponent } from '../sert/sert-team.component';
import { TrainingFormComponent } from '../training/training-form.component';
import { ReportListComponent } from '../reports/report-list.component';
import { ReportComponent } from '../reports/report.component';
import { ReportTrainingSessionsComponent } from '../reports/training-sessions.component';
import { ReportDrillsComponent } from '../reports/drills.component';
import { ReportSafetyCommitteeComponent } from '../reports/safety-committee.component';
import { ParticipantsWithoutCertificateComponent } from '../reports/participants-without-certificate.component';
import { CertificationsWithoutTrainingComponent } from '../reports/certifications-without-training.component';
import { EmergencyNumberListComponent } from '../emergency-number/emergency-number-list.component';
import { EmergencyNumberComponent } from '../emergency-number/emergency-number.component';
import { SignalListComponent } from '../signal/signal-list.component';
import { SignalComponent } from '../signal/signal.component';
import { EpasmContainerComponent } from '../epasm/epasm-container.component';
import { EpasmHomeComponent } from '../epasm/epasm-home.component';
import { SergComponent } from '../epasm/guides/serg.component';
import { SafetyCommitteeMinuteFormComponent } from '../safety-committee/safety-committee-minute-form.component';
import { DrillRecordFormComponent } from '../drills/drill-record-form.component';
import { DrillRecordViewComponent } from '../drills/drill-record-view.component';
import { SafetyCommitteeMinuteViewComponent } from '../safety-committee/safety-committee-minute-view.component';
import { TrainingFormViewComponent } from '../training/training-form-view.component';
import { SafetyStarComponent } from '../safety-star/safety-star.component';
import { SafetyStarListComponent } from '../safety-star/safety-star-list.component';
import { EventsComponent } from '../events/events.component';
import { EventListComponent } from '../events/event-list.component';
import { EmppComponent } from '../epasm/guides/empp.component';
import { PepbComponent } from '../epasm/guides/pepb.component';
import { BellScheduleImportComponent } from '../bell-schedule/bell-schedule-import.component';
import { EmergencyNumberAddComponent } from '../emergency-number/emergency-number-add.component';
import { EmergencyNumberEditComponent } from '../emergency-number/emergency-number-edit.component';
import { EmergencyNumberImportComponent } from '../emergency-number/emergency-number-import.component';
import { LocationAddComponent } from '../location/location-add.component';
import { LocationEditComponent } from '../location/location-edit.component';
import { LocationImportComponent } from '../location/location-import.component';
import { LocationAutogenerateComponent } from '../location/location-autogenerate.component';
import { LocationListComponent } from '../location/location-list.component';
import { LocationComponent } from '../location/location.component';

const schoolInfoRoutes: Routes = [
    { path: 'view', component: AccountViewComponent, data: { breadcrumb: 'View' } },
    { path: 'edit', component: AccountEditComponent, data: { breadcrumb: 'Edit' } },
    {
        path: 'roster',
        data: { breadcrumb: 'Staff' },
        component: RosterComponent,
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: RosterListComponent, data: { breadcrumb: 'All Members' } },
            { path: 'add', component: RosterAddComponent, data: { breadcrumb: 'Add Member' } },
            { path: 'import', component: RosterImportComponent, data: { breadcrumb: 'Import Roster' } },
            { path: 'photos', component: RosterPhotosComponent, data: { breadcrumb: 'Photos' } },
            { path: 'view/:userId', component: RosterViewComponent, data: { breadcrumb: 'View Member' } },
            { path: 'edit/:userId', component: RosterEditComponent, data: { breadcrumb: 'Edit Member' } },
        ],
    },
    {
        path: 'bell-schedule',
        component: BellScheduleComponent,
        data: { breadcrumb: 'Bell Schedule' },
        children: [
            { path: '', redirectTo: 'view', pathMatch: 'full' },
            { path: 'view', component: BellScheduleViewComponent, data: { breadcrumb: 'View' } },
            { path: 'edit', component: BellScheduleEditComponent, data: { breadcrumb: 'Edit' } },
            { path: 'import', component: BellScheduleImportComponent, data: { breadcrumb: 'Import' } },
            { path: 'calendar', component: AnnualCalendarComponent, data: { breadcrumb: 'Calendar' } },
        ],
    },
    {
        path: 'emergency-numbers',
        component: EmergencyNumberComponent,
        data: { breadcrumb: 'Emergency Numbers' },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: EmergencyNumberListComponent, data: { breadcrumb: 'All Numbers' } },
            { path: 'import', component: EmergencyNumberImportComponent, data: { breadcrumb: 'Import' } },
            { path: 'add', component: EmergencyNumberAddComponent, data: { breadcrumb: 'Add Emergency Number' } },
            { path: 'edit/:id', component: EmergencyNumberEditComponent, data: { breadcrumb: 'Edit Emergency Number' } },
        ],
    },
    {
        path: 'locations',
        component: LocationComponent,
        data: { breadcrumb: 'Locations' },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: LocationListComponent, data: { breadcrumb: 'All Locations' } },
            { path: 'import', component: LocationImportComponent, data: { breadcrumb: 'Import' } },
            { path: 'autogenerate', component: LocationAutogenerateComponent, data: { breadcrumb: 'Auto-Generate' } },
            { path: 'add', component: LocationAddComponent, data: { breadcrumb: 'Add Location' } },
            { path: 'edit/:id', component: LocationEditComponent, data: { breadcrumb: 'Edit Location' } },
        ],
    },
    {
        path: 'maps',
        component: MapsComponent,
        data: { breadcrumb: 'Maps' },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: MapsListComponent, data: { breadcrumb: 'All Maps' } },
        ],
    },
    {
        path: 'signals',
        component: SignalComponent,
        data: { breadcrumb: 'Signals' },
        resolve: { accountId: SchoolAccountIdResolver },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: SignalListComponent, data: { breadcrumb: 'All Signals' } },
        ],
    },
    {
        path: 'sert',
        component: SertComponent,
        data: { breadcrumb: 'SERT' },
        children: [
            { path: '', redirectTo: 'master-list', pathMatch: 'full' },
            { path: 'master-list', component: SertMasterListComponent, data: { breadcrumb: 'SERT Master List' } },
            { path: 'charts', component: SertTeamComponent, data: { breadcrumb: 'SERT Organization Chart' } },
        ],
    },
    {
        path: 'safety-committee',
        component: SafetyCommitteeComponent,
        children: [
            { path: '', redirectTo: 'minutes', pathMatch: 'full' },
            { path: 'minutes', component: SafetyCommitteeMinutesListComponent, data: { breadcrumb: 'Minutes' } },
            { path: 'add', component: SafetyCommitteeMinuteFormComponent, data: { breadcrumb: 'Add Minute Record' } },
            { path: 'edit/:minuteId', component: SafetyCommitteeMinuteFormComponent, data: { breadcrumb: 'Edit Minute Record' } },
            { path: 'view/:minuteId', component: SafetyCommitteeMinuteViewComponent, data: { breadcrumb: 'View Minute Record' } },
        ],
    },
    {
        path: 'record-of-training',
        component: TrainingComponent,
        data: { breadcrumb: 'Record of Trainings' },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: TrainingsListComponent, data: { breadcrumb: 'All Training' } },
            { path: 'add', component: TrainingFormComponent, data: { breadcrumb: 'Add Training Record' } },
            { path: 'edit/:trainingId', component: TrainingFormComponent, data: { breadcrumb: 'Edit Training Record' } },
            { path: 'view/:trainingId', component: TrainingFormViewComponent, data: { breadcrumb: 'View Training Record' } },
        ],
    },
    {
        path: 'reports',
        component: ReportComponent,
        data: { breadcrumb: 'Reports' },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: ReportListComponent, data: { breadcrumb: 'List of reports' } },
            { path: 'training-sessions', component: ReportTrainingSessionsComponent, data: { breadcrumb: 'Training Sessions' } },
            { path: 'drills', component: ReportDrillsComponent, data: { breadcrumb: 'Drills' } },
            { path: 'safety-committee', component: ReportSafetyCommitteeComponent, data: { breadcrumb: 'Safety Committee Meetings' } },
            {
                path: 'participants-without-certificate',
                component: ParticipantsWithoutCertificateComponent,
                data: { breadcrumb: 'Participants Without Certificate' },
            },
            {
                path: 'certifications-without-training',
                component: CertificationsWithoutTrainingComponent,
                data: { breadcrumb: 'Certifications Without Training' },
            },
        ],
    },
    {
        path: 'drills',
        component: DrillsComponent,
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: DrillRecordsListComponent, data: { breadcrumb: 'Drills' } },
            { path: 'add', component: DrillRecordFormComponent, data: { breadcrumb: 'Add Drill Results Record' } },
            { path: 'edit/:drillId', component: DrillRecordFormComponent, data: { breadcrumb: 'Edit Drill Results Record' } },
            { path: 'view/:drillId', component: DrillRecordViewComponent, data: { breadcrumb: 'View Drill Results Record' } },
        ],
    },
    {
        path: 'safety-star',
        component: SafetyStarComponent,
        data: { breadcrumb: 'Safety Star' },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: SafetyStarListComponent, data: { breadcrumb: 'All Safety Stars' } },
        ],
    },
    { path: 'laws-and-resources', component: UsMapComponent, data: { breadcrumb: 'Laws, Regulations and Resources' } },
    {
        path: 'emergency-plans-and-supplemental-materials',
        component: EpasmContainerComponent,
        data: { breadcrumb: 'Emergency Plans and Supplemental Materials' },
        children: [
            { path: '', redirectTo: 'home', pathMatch: 'full' },
            { path: 'home', component: EpasmHomeComponent, data: { breadcrumb: 'Home' } },
            {
                path: 'school-emergency-reference-guide',
                component: SergComponent,
                data: { breadcrumb: 'School Emergency Reference Guide' },
            },
            {
                path: 'emergency-map-and-procedures-poster',
                component: EmppComponent,
                data: { breadcrumb: 'Emergency Map and Procedures Poster' },
            },
            {
                path: 'parent-emergency-procedures-brochure',
                component: PepbComponent,
                data: { breadcrumb: 'Parent Emergency Procedures Brochure' },
            },
        ],
    },
    {
        path: 'security-vulnerability-assessments',
        loadChildren: () => import('../sva/sva.module').then(m => m.SvaModule),
        data: { breadcrumb: 'Security & Vulnerability Assessments' },
    },
    {
        path: 'events',
        component: EventsComponent,
        data: { breadcrumb: 'Events' },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: EventListComponent, data: { breadcrumb: 'Event Log' } },
        ],
    },
];

const routes: Routes = [
    {
        path: ':clientId',
        component: ClientContainerComponent,
        canActivate: [SchoolAuthGuard],
        resolve: { client: ClientResolver },
        children: [
            {
                path: '',
                component: SchoolComponent,
                resolve: { accountTree: schoolPortalInitAccountTree },
                children: [
                    { path: 'profile', component: ProfileComponent, data: { breadcrumb: 'Profile' } },
                    { path: 'change-password', component: ChangePasswordComponent, data: { breadcrumb: 'Change Password' } },
                    {
                        path: 'schools',
                        component: SchoolContainerComponent,
                        children: [
                            {
                                path: ':schoolId',
                                component: AccountComponent,
                                resolve: { school: SchoolResolver, breadcrumb: SchoolBreadCrumbResolver },
                                data: { breadcrumb: 'School' },
                                children: [
                                    { path: '', redirectTo: 'welcome', pathMatch: 'full' },
                                    { path: 'welcome', component: AccountHomeComponent, data: { breadcrumb: 'Welcome' } },
                                    { path: '', component: SchoolInfoContainerComponent, children: schoolInfoRoutes },
                                ],
                            },
                        ],
                    },
                ],
            },
        ],
    },
];
@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class SchoolRoutingModule {}
