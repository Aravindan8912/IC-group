import { Routes } from '@angular/router';
import { RosterComponent } from '../roster/roster.component';
import { StaffPositionImportComponent } from '../roster/staff-position-import.component';
import { StaffPositionListComponent } from '../roster/staff-position-list.component';
import { SertRoleImportComponent } from '../sert/sert-role-import.component';
import { SertRoleListComponent } from '../sert/sert-role-list.component';
import { SertComponent } from '../sert/sert.component';
import { SignalImportComponent } from '../signal/signal-import.component';
import { SignalListComponent } from '../signal/signal-list.component';
import { SignalComponent } from '../signal/signal.component';
import { ClientAccountIdResolver } from './client.resolver';

export const getClientRoutes = (): Routes => [
    {
        path: 'position-titles',
        component: RosterComponent,
        data: { breadcrumb: 'Position Titles' },
        resolve: { accountId: ClientAccountIdResolver },
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: StaffPositionListComponent, data: { breadcrumb: 'All Titles' } },
            { path: 'import', component: StaffPositionImportComponent, data: { breadcrumb: 'Import' } },
        ],
    },
    {
        path: 'signals',
        component: SignalComponent,
        data: { breadcrumb: 'Signals' },
        resolve: { accountId: ClientAccountIdResolver },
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
        resolve: { accountId: ClientAccountIdResolver },
        children: [
            { path: '', redirectTo: 'roles', pathMatch: 'full' },
            { path: 'roles', component: SertRoleListComponent, data: { breadcrumb: 'SERT Nomenclature' } },
            { path: 'import', component: SertRoleImportComponent, data: { breadcrumb: 'Import' } },
        ],
    },
];
