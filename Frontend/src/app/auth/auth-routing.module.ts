import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { AuthComponent } from './auth.component';
import { ForgotPaswordComponent } from './forgot-password/forgot-password.component';
import { LoginComponent } from './login/login.component';
import { ResetPaswordComponent } from './reset-password/reset-password.component';
import { NoAccessComponent } from './others/no-access.component';
import { NoSchoolComponent } from './others/no-school-selected.component';
import { SubscriptionExpiredComponent } from './others/subscription-expired.component';

const routes: Routes = [
    {
        path: '',
        component: AuthComponent,
        children: [
            { path: '', redirectTo: 'signin', pathMatch: 'full' },
            { path: 'signin', component: LoginComponent },
            { path: 'forgot-password', component: ForgotPaswordComponent },
            { path: 'reset-password/:id', component: ResetPaswordComponent },
            { path: 'no-access', component: NoAccessComponent },
            { path: 'no-school-selected', component: NoSchoolComponent },
            { path: 'subscription-expired', component: SubscriptionExpiredComponent },
        ],
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class AuthRoutingModule {}
