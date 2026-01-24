import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PlansComponent } from './plans.component';
import { PlansListComponent } from './plans-list.component';
import { PlansAddComponent } from './plans-add.component';
import { PlansEditComponent } from './plans-edit.component';

const routes: Routes = [{
    path: '',
    component: PlansComponent,
    data: { breadcrumb: 'Plans' },
    children: [
        { path: '', redirectTo: 'list', pathMatch: 'full' },
        { path: 'list', component: PlansListComponent, data: { breadcrumb: 'All Plans' } },
        { path: 'add', component: PlansAddComponent, data: { breadcrumb: 'Add Plan' } },
        { path: 'edit/:id', component: PlansEditComponent, data: { breadcrumb: 'Edit Plan' } },
    ]
}]

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class PlansRoutingModule { }