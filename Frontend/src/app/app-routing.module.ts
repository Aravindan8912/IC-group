import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

const routes: Routes = [
    { path: '', redirectTo: 'auth', pathMatch: 'full' },
    {
        path: 'auth',
        loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule),
    },
    { path: 'ic-group', loadChildren: () => import('./admin-portal/admin.module').then(m => m.AdminModule) },
    { path: 'client-portal', loadChildren: () => import('./client-portal/client.module').then(m => m.ClientModule) },
    { path: 'school-portal', loadChildren: () => import('./school-portal/school.module').then(m => m.SchoolModule) },
    { path: 'guest', loadChildren: () => import('./guest/guest.module').then(m => m.GuestModule) },
    // Payment success route - accessible at /payment/success (Bill.com redirect)
    // Note: This route requires authentication and will redirect to login if not authenticated
    { 
        path: 'payment', 
        loadChildren: () => import('./admin-portal/admin.module').then(m => m.AdminModule) 
    },
];

@NgModule({
    imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'top', anchorScrolling: 'enabled' })],
    exports: [RouterModule],
})
export class AppRoutingModule {}
