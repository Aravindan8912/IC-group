import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ClientComponent } from './client.component';
import { AccountComponent } from '../account/account.component';
import { AccountListComponent } from '../account/account-list.component';
import { AccountContainerComponent } from '../account/account-container.component';
import { ClientViewComponent } from '../clients/client-view.component';
import { ClientEditComponent } from '../clients/client-edit.component';
import { ClientHomeComponent } from '../clients/client-home.component';
import { ClientBreadCrumbResolver, ClientResolver } from '../clients/client.resolver';
import { SchoolResolver } from '../account/school.resolver';
import { AccountViewComponent } from '../account/account-view.component';
import { ChangePasswordComponent } from '../profile/change-password.component';
import { ProfileComponent } from '../profile/profile.component';
import { SchoolBreadCrumbResolver } from '../school-portal/school.resolve';
import { PlansComponent } from '../plans/plans.component';
import { PlansListComponent } from '../plans/plans-list.component';
import { PlansAddComponent } from '../plans/plans-add.component';
import { PlansEditComponent } from '../plans/plans-edit.component';

const routes: Routes = [
    {
        path: '',
        component: ClientComponent,
        children: [
            {
                path: ':clientId',
                component: ClientHomeComponent,
                data: { breadcrumb: 'Client' },
                resolve: { client: ClientResolver, breadcrumb: ClientBreadCrumbResolver },
                children: [
                    { path: '', redirectTo: 'view', pathMatch: 'full' },
                    { path: 'profile', component: ProfileComponent, data: { breadcrumb: 'Profile' } },
                    {
                        path: 'change-password',
                        children: [
                            { path: '', redirectTo: 'view', pathMatch: 'full' },
                            { path: 'view', component: ChangePasswordComponent, data: { breadcrumb: 'Change Password' } },
                        ],
                    },
                    { path: 'view', component: ClientViewComponent, data: { breadcrumb: 'View' } },
                    { path: 'edit', component: ClientEditComponent, data: { breadcrumb: 'Edit' } },
                    { path: 'plans', component: PlansComponent, data: { breadcrumb: 'Plans' } },
                    { path: 'plans/list', component: PlansListComponent, data: { breadcrumb: 'Plans List' } },
                    { path: 'plans/add', component: PlansAddComponent, data: { breadcrumb: 'Add Plan' } },
                    { path: 'plans/edit/:id', component: PlansEditComponent, data: { breadcrumb: 'Edit Plan' } },
                    {
                        path: 'schools',
                        component: AccountComponent,
                        data: { breadcrumb: 'Schools' },
                        children: [
                            { path: '', redirectTo: 'list', pathMatch: 'full' },
                            { path: 'list', component: AccountListComponent, data: { breadcrumb: 'All Schools' } },
                            {
                                path: ':schoolId',
                                component: AccountContainerComponent,
                                data: { breadcrumb: 'School Info' },
                                resolve: { school: SchoolResolver, breadcrumb: SchoolBreadCrumbResolver },
                                children: [
                                    { path: '', redirectTo: 'view', pathMatch: 'full' },
                                    { path: 'view', component: AccountViewComponent, data: { breadcrumb: 'View School' } },
                                ],
                            },
                        ],
                    },
                    {
                        path: 'subscription',
                        loadChildren: () => import('../subscription/subscription-routing.module').then(m => m.SubscriptionRoutingModule),
                        data: { breadcrumb: 'Subscription' },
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
export class ClientRoutingModule {}
