import { Routes } from '@angular/router';
import { AccountEditComponent } from '../account/account-edit.component';
import { BellScheduleEditComponent } from '../bell-schedule/bell-schedule-edit.component';
import { BellScheduleImportComponent } from '../bell-schedule/bell-schedule-import.component';
import { BellScheduleViewComponent } from '../bell-schedule/bell-schedule-view.component';
import { BellScheduleComponent } from '../bell-schedule/bell-schedule.component';
import { EmergencyNumberAddComponent } from '../emergency-number/emergency-number-add.component';
import { EmergencyNumberEditComponent } from '../emergency-number/emergency-number-edit.component';
import { EmergencyNumberImportComponent } from '../emergency-number/emergency-number-import.component';
import { EmergencyNumberListComponent } from '../emergency-number/emergency-number-list.component';
import { EmergencyNumberComponent } from '../emergency-number/emergency-number.component';
import { RosterAddComponent } from '../roster/roster-add.component';
import { RosterEditComponent } from '../roster/roster-edit.component';
import { RosterImportComponent } from '../roster/roster-import.component';
import { RosterListComponent } from '../roster/roster-list.component';
import { RosterPhotosComponent } from '../roster/roster-photos.component';
import { RosterViewComponent } from '../roster/roster-view.component';
import { RosterComponent } from '../roster/roster.component';
import { StaffPositionImportComponent } from '../roster/staff-position-import.component';
import { StaffPositionListComponent } from '../roster/staff-position-list.component';
import { SertRoleImportComponent } from '../sert/sert-role-import.component';
import { SertRoleListComponent } from '../sert/sert-role-list.component';
import { SertComponent } from '../sert/sert.component';
import { SignalImportComponent } from '../signal/signal-import.component';
import { SignalListComponent } from '../signal/signal-list.component';
import { SignalComponent } from '../signal/signal.component';
import { AnnualCalendarComponent } from '../bell-schedule/annual-calendar.component';
import { AnnualCalendarImportComponent } from '../bell-schedule/annual-calendar-import.component';
import { MapsListComponent } from '../maps/map-list.component';
import { MapsComponent } from '../maps/maps.component';
import { SchoolAccountIdResolver } from '../account/school.resolver';
import { LocationComponent } from '../location/location.component';
import { LocationListComponent } from '../location/location-list.component';
import { LocationImportComponent } from '../location/location-import.component';
import { LocationAutogenerateComponent } from '../location/location-autogenerate.component';
import { LocationAddComponent } from '../location/location-add.component';
import { LocationEditComponent } from '../location/location-edit.component';

export const getSchoolRoutes = (): Routes => [
    { path: 'edit', component: AccountEditComponent, data: { breadcrumb: 'Edit School' } },
    { path: 'edit-photos', component: AccountEditComponent, data: { breadcrumb: 'Edit School' } },
    {
        path: 'position-titles',
        component: RosterComponent,
        data: { breadcrumb: 'Position Titles' },
        resolve: { accountId: SchoolAccountIdResolver },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: StaffPositionListComponent, data: { breadcrumb: 'All Titles' } },
            { path: 'import', component: StaffPositionImportComponent, data: { breadcrumb: 'Import' } },
        ],
    },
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
            { path: 'calendar-import', component: AnnualCalendarImportComponent, data: { breadcrumb: 'Calendar Import' } },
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
            { path: 'import', component: SignalImportComponent, data: { breadcrumb: 'Import' } },
        ],
    },
    {
        path: 'sert',
        component: SertComponent,
        data: { breadcrumb: 'SERT' },
        resolve: { accountId: SchoolAccountIdResolver },
        children: [
            { path: '', redirectTo: 'roles', pathMatch: 'full' },
            { path: 'roles', component: SertRoleListComponent, data: { breadcrumb: 'SERT Nomenclature' } },
            { path: 'import', component: SertRoleImportComponent, data: { breadcrumb: 'Import' } },
        ],
    },
];
