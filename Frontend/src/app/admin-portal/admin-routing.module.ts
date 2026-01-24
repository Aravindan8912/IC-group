import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminComponent } from './admin.component';
import { ICGroupAuthGuard } from './icgroup-auth.guard';
import { TeamComponent } from '../icgroup-team/team.component';
import { TeamAddComponent } from '../icgroup-team/team-add.component';
import { TeamEditComponent } from '../icgroup-team/team-edit.component';
import { TeamListComponent } from '../icgroup-team/team-list.component';
import { AccountComponent } from '../account/account.component';
import { AccountListComponent } from '../account/account-list.component';
import { AccountAddComponent } from '../account/account-add.component';
import { AccountImportComponent } from '../account/account-import.component';
import { SafetyCommitteeComponent } from '../safety-committee/safety-committee.component';
import { SafetyCommitteeMinutesListComponent } from '../safety-committee/safety-committee-minutes-list.component';
import { DrillsComponent } from '../drills/drills.component';
import { DrillRecordsListComponent } from '../drills/drill-record-list.component';
import { AccountContainerComponent } from '../account/account-container.component';
import { ClientsComponent } from '../clients/clients.component';
import { ClientsListComponent } from '../clients/clients-list.component';
import { ClientAddComponent } from '../clients/client-add.component';
import { ClientViewComponent } from '../clients/client-view.component';
import { ClientEditComponent } from '../clients/client-edit.component';
import { ClientDetailComponent } from '../clients/client-detail.component';
import { ClientBreadCrumbResolver, ClientResolver } from '../clients/client.resolver';
import { SchoolResolver } from '../account/school.resolver';
import { TrainingComponent } from '../training/training.component';
import { TrainingsListComponent } from '../training/training-list.component';
import { UsMapComponent } from '../shared/components/us-map.component';
import { LawsComponent } from '../laws/laws.component';
import { LawsListComponent } from '../laws/laws-list.component';
import { SchoolStatusComponent } from '../clients/school-status.component';
import { getSchoolRoutes } from './school-routing.helper';
import { AccountStatusComponent } from '../account/account-status.component';
import { AccountWalkthroughComponent } from '../account/account-walkthrough.component';
import { AccountViewComponent } from '../account/account-view.component';
import { AnnualCalendarComponent } from '../bell-schedule/annual-calendar.component';
import { AnnualCalendarImportComponent } from '../bell-schedule/annual-calendar-import.component';
import { ChangePasswordComponent } from '../profile/change-password.component';
import { ProfileComponent } from '../profile/profile.component';
import { TrainingFormComponent } from '../training/training-form.component';
import { ReportComponent } from '../reports/report.component';
import { ReportListComponent } from '../reports/report-list.component';
import { ReportTrainingSessionsComponent } from '../reports/training-sessions.component';
import { ReportDrillsComponent } from '../reports/drills.component';
import { ReportSafetyCommitteeComponent } from '../reports/safety-committee.component';
import { SchoolBreadCrumbResolver } from '../school-portal/school.resolve';
import { ClientAccountStatusComponent } from '../clients/client-account-status.component';
import { getClientRoutes } from '../clients/client-routing.helper';
import { ClientWalkthroughComponent } from '../clients/client-walkthrough.component';
import { ClientStatusComponent } from '../clients/client-status.component';
import { TrainingFormViewComponent } from '../training/training-form-view.component';
import { CertificationsWithoutTrainingComponent } from '../reports/certifications-without-training.component';
import { ParticipantsWithoutCertificateComponent } from '../reports/participants-without-certificate.component';
import { DataExceptionReportComponent } from '../reports/data-exception-report.component';
import { ResourcesComponent } from '../resources/resources.component';
import { ResourcesListComponent } from '../resources/resources-list.component';
import { GuideSectionTemplatesListComponent } from '../epasm/guides/guide-section-templates-list.component';
import { EpasmContainerComponent } from '../epasm/epasm-container.component';
import { CohortListComponent } from '../drills/cohort-list.component';
import { InvoiceComponent } from '../invoice/invoice.component';
import { InvoiceListComponent } from '../invoice/invoice-list.component';
import { InvoiceAddComponent } from '../invoice/invoice-add.component';
import { InvoiceEditComponent } from '../invoice/invoice-edit.component';
import { InvoiceViewComponent } from '../invoice/invoice-view.component';
import { PaymentComponent } from '../payment/payment.component';
import { PaymentListComponent } from '../payment/payment-list.component';
import { PaymentCreateComponent } from '../payment/payment-create.component';
import { PaymentViewComponent } from '../payment/payment-view.component';
import { SubscriptionComponent } from '../subscription/subscription.component';
import { SubscriptionListComponent } from '../subscription/subscription-list.component';
import { SubscriptionAddComponent } from '../subscription/subscription-add.component';
import { SubscriptionEditComponent } from '../subscription/subscription-edit.component';
import { SubscriptionViewComponent } from '../subscription/subscription-view.component';
import { SubscriptionBreadCrumbResolver, SubscriptionResolver } from '../subscription/subscription.resolver';
import { TrainingExceptionReportComponent } from '../reports/training-exception-report.component';
import { SISListComponent } from '../sis-client/sis-list.component';
import { SISFormComponent } from '../sis-client/sis-form.component';
import { PlansComponent } from '../plans/plans.component';
import { PlansListComponent } from '../plans/plans-list.component';
import { PlansAddComponent } from '../plans/plans-add.component';
import { PlansEditComponent } from '../plans/plans-edit.component';

const routes: Routes = [
    {
        path: '',
        component: AdminComponent,
        canActivate: [ICGroupAuthGuard],
        children: [
            { path: '', redirectTo: 'clients', pathMatch: 'full' },
            {
                path: 'team',
                component: TeamComponent,
                data: { breadcrumb: 'Team' },
                children: [
                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                    { path: 'list', component: TeamListComponent, data: { breadcrumb: 'All Members' } },
                    { path: 'add', component: TeamAddComponent, data: { breadcrumb: 'Add Member' } },
                    { path: 'edit/:userId', component: TeamEditComponent, data: { breadcrumb: 'Edit Member' } },
                ],
            },
            {
                path: 'clients',
                component: ClientsComponent,
                data: { breadcrumb: 'Clients' },
                children: [
                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                    { path: 'list', component: ClientsListComponent, data: { breadcrumb: 'All Clients' } },
                    { path: 'client-status', component: ClientStatusComponent, data: { breadcrumb: 'Client Status' } },
                    { path: 'exception-report', component: DataExceptionReportComponent, data: { breadcrumb: 'Exception Report' } },
                    { path: 'add', component: ClientAddComponent, data: { breadcrumb: 'Add Client' } },
                    {
                        path: ':clientId',
                        component: ClientDetailComponent,
                        data: { breadcrumb: 'Client' },
                        resolve: { client: ClientResolver, breadcrumb: ClientBreadCrumbResolver },
                        children: [
                            { path: '', redirectTo: 'view', pathMatch: 'full' },
                            { path: 'view', component: ClientViewComponent, data: { breadcrumb: 'View' } },
                            { path: 'edit', component: ClientEditComponent, data: { breadcrumb: 'Edit' } },
                            { path: 'plans', component: PlansComponent, data: { breadcrumb: 'Plans' } },
                            { path: 'plans/list', component: PlansListComponent, data: { breadcrumb: 'Plans List' } },
                            { path: 'plans/add', component: PlansAddComponent, data: { breadcrumb: 'Add Plan' } },
                            { path: 'plans/edit/:id', component: PlansEditComponent, data: { breadcrumb: 'Edit Plan' } },
                            {
                                path: 'walkthrough',
                                component: ClientWalkthroughComponent,
                                data: { breadcrumb: 'Onboarding' },
                                children: [
                                    { path: '', redirectTo: 'status', pathMatch: 'full' },
                                    { path: 'status', component: ClientAccountStatusComponent, data: { breadcrumb: 'Status' } },
                                    ...getClientRoutes(),
                                ],
                            },
                            { path: 'school-status', component: SchoolStatusComponent, data: { breadcrumb: 'Status' } },
                            { path: 'calendar', component: AnnualCalendarComponent, data: { breadcrumb: 'Calendar' } },
                            { path: 'calendar-import', component: AnnualCalendarImportComponent, data: { breadcrumb: 'Calendar Import' } },
                            {
                                path: 'record-of-training',
                                component: TrainingComponent,
                                data: { breadcrumb: 'Record of Trainings' },
                                children: [
                                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                                    { path: 'list', component: TrainingsListComponent, data: { breadcrumb: 'All Training' } },
                                    {
                                        path: 'exception-report',
                                        component: TrainingExceptionReportComponent,
                                        data: { breadcrumb: 'Exception Report' },
                                    },
                                    { path: 'add', component: TrainingFormComponent, data: { breadcrumb: 'Add Training Record' } },
                                    {
                                        path: 'edit/:trainingId',
                                        component: TrainingFormComponent,
                                        data: { breadcrumb: 'Edit Training Record' },
                                    },
                                    {
                                        path: 'view/:trainingId',
                                        component: TrainingFormViewComponent,
                                        data: { breadcrumb: 'View Training Record' },
                                    },
                                ],
                            },
                            {
                                path: 'reports',
                                component: ReportComponent,
                                data: { breadcrumb: 'Reports' },
                                children: [
                                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                                    { path: 'list', component: ReportListComponent, data: { breadcrumb: 'List of reports' } },
                                    {
                                        path: 'training-sessions',
                                        component: ReportTrainingSessionsComponent,
                                        data: { breadcrumb: 'Training Sessions' },
                                    },
                                    { path: 'drills', component: ReportDrillsComponent, data: { breadcrumb: 'Drills' } },
                                    {
                                        path: 'safety-committee',
                                        component: ReportSafetyCommitteeComponent,
                                        data: { breadcrumb: 'Safety Committee Meetings' },
                                    },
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
                            { path: 'sis-information', component: SISListComponent, data: { breadcrumb: 'SIS Information' } },
                            { path: 'sis-information/create', component: SISFormComponent, data: { breadcrumb: 'Create SIS Information' } },
                            {
                                path: 'schools',
                                component: AccountComponent,
                                data: { breadcrumb: 'Schools' },
                                children: [
                                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                                    { path: 'list', component: AccountListComponent, data: { breadcrumb: 'All Schools' } },
                                    {
                                        path: 'import-schools',
                                        component: AccountImportComponent,
                                        data: { breadcrumb: 'Import School Data' },
                                    },
                                    { path: 'add', component: AccountAddComponent, data: { breadcrumb: 'Add School' } },
                                    {
                                        path: 'walkthrough/:schoolId',
                                        component: AccountWalkthroughComponent,
                                        data: { breadcrumb: 'Onboarding' },
                                        resolve: { school: SchoolResolver, breadcrumb: SchoolBreadCrumbResolver },
                                        children: [
                                            { path: '', redirectTo: 'status', pathMatch: 'full' },
                                            { path: 'status', component: AccountStatusComponent, data: { breadcrumb: 'Status' } },
                                            ...getSchoolRoutes(),
                                        ],
                                    },
                                    {
                                        path: ':schoolId',
                                        component: AccountContainerComponent,
                                        data: { breadcrumb: 'School Info' },
                                        resolve: { school: SchoolResolver, breadcrumb: SchoolBreadCrumbResolver },
                                        children: [
                                            { path: '', redirectTo: 'view', pathMatch: 'full' },
                                            { path: 'view', component: AccountViewComponent, data: { breadcrumb: 'View School' } },
                                            ...getSchoolRoutes(),
                                            {
                                                path: 'safety-committee',
                                                component: SafetyCommitteeComponent,
                                                children: [
                                                    { path: '', redirectTo: 'minutes', pathMatch: 'full' },
                                                    {
                                                        path: 'minutes',
                                                        component: SafetyCommitteeMinutesListComponent,
                                                        data: { breadcrumb: 'Minutes' },
                                                    },
                                                ],
                                            },
                                            {
                                                path: 'drills',
                                                component: DrillsComponent,
                                                children: [
                                                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                                                    { path: 'list', component: DrillRecordsListComponent, data: { breadcrumb: 'Drills' } },
                                                ],
                                            },
                                            {
                                                path: 'record-of-training',
                                                component: TrainingComponent,
                                                children: [
                                                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                                                    {
                                                        path: 'list',
                                                        component: TrainingsListComponent,
                                                        data: { breadcrumb: 'Record of Training' },
                                                    },
                                                ],
                                            },
                                            {
                                                path: 'laws-and-resources',
                                                component: UsMapComponent,
                                                data: { breadcrumb: 'Laws, Regulations and Resources' },
                                            },
                                        ],
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            {
                path: 'cohorts',
                component: DrillsComponent,
                data: { breadcrumb: 'Cohorts' },
                children: [
                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                    { path: 'list', component: CohortListComponent, data: { breadcrumb: 'All Cohorts' } },
                ],
            },
            {
                path: 'laws-regulations',
                component: LawsComponent,
                data: { breadcrumb: 'Laws & Regulations' },
                children: [
                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                    { path: 'list', component: LawsListComponent, data: { breadcrumb: 'All Laws & Regulations' } },
                ],
            },
            {
                path: 'resources',
                component: ResourcesComponent,
                data: { breadcrumb: 'Resources' },
                children: [
                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                    { path: 'list', component: ResourcesListComponent, data: { breadcrumb: 'All Resources' } },
                ],
            },
            {
                path: 'flipcharts',
                component: EpasmContainerComponent,
                data: { breadcrumb: 'Flipcharts' },
                children: [
                    { path: '', redirectTo: 'home', pathMatch: 'full' },
                    {
                        path: 'section-templates',
                        component: GuideSectionTemplatesListComponent,
                        data: { breadcrumb: 'Section Templates' },
                    },
                ],
            },
            {
                path: 'subscriptions',
                component: SubscriptionComponent,
                data: { breadcrumb: 'Subscriptions' },
                children: [
                    { path: '', redirectTo: 'list', pathMatch: 'full' },
                    { path: 'list', component: SubscriptionListComponent, data: { breadcrumb: 'All Subscriptions' } },
                    { path: 'add', component: SubscriptionAddComponent, data: { breadcrumb: 'Add Subscription' } },
                    {
                        path: 'invoice',
                        component: InvoiceComponent,
                        data: { breadcrumb: 'Invoices' },
                        children: [
                            { path: '', redirectTo: 'list', pathMatch: 'full' },
                            { path: 'list', component: InvoiceListComponent, data: { breadcrumb: 'All Invoices' } },
                            { path: 'add', component: InvoiceAddComponent, data: { breadcrumb: 'Add Invoice' } },
                            { path: 'edit/:invoiceId', component: InvoiceEditComponent, data: { breadcrumb: 'Edit Invoice' } },
                            { path: 'view/:invoiceId', component: InvoiceViewComponent, data: { breadcrumb: 'View Invoice' } },
                        ],
                    },
                    {
                        path: 'payment',
                        component: PaymentComponent,
                        data: { breadcrumb: 'Payments' },
                        children: [
                            { path: '', redirectTo: 'list', pathMatch: 'full' },
                            { path: 'list', component: PaymentListComponent, data: { breadcrumb: 'All Payments' } },
                            { path: 'add', component: PaymentCreateComponent, data: { breadcrumb: 'Add Payment' } },
                            { path: 'view/:paymentId', component: PaymentViewComponent, data: { breadcrumb: 'View Payment' } },

                        ],
                    },
                    {
                        path: ':subscriptionId',
                        component: SubscriptionComponent,
                        data: { breadcrumb: 'Subscription' },
                        resolve: {
                            subscription: SubscriptionResolver,
                            breadcrumb: SubscriptionBreadCrumbResolver,
                        },
                        children: [
                            { path: '', redirectTo: 'view', pathMatch: 'full' },
                            { path: 'view', component: SubscriptionViewComponent, data: { breadcrumb: 'View Subscription' } },
                            { path: 'edit', component: SubscriptionEditComponent, data: { breadcrumb: 'Edit Subscription' } },
                        ],
                    },
                ],
            },
            { path: 'profile', component: ProfileComponent, data: { breadcrumb: 'Profile' } },
            { path: 'change-password', component: ChangePasswordComponent, data: { breadcrumb: 'Change Password' } },
        ],
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class AdminRoutingModule {}
