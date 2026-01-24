import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SvaComponent } from './sva.component';
import { SvaListComponent } from './sva-list.component';
import { SvaCreateComponent } from './sva-create.component';
import { SvaOverviewComponent } from './sva-overview.component';
import { SvaSurveyComponent } from './sva-survey.component';

const routes: Routes = [
    {
        path: '',
        component: SvaComponent,
        children: [
            { path: '', redirectTo: 'list', pathMatch: 'full' },
            { path: 'list', component: SvaListComponent, data: { breadcrumb: 'All Surveys' } },
            { path: 'overview/:id', component: SvaOverviewComponent, data: { breadcrumb: 'Survey Overview' } },
            { path: 'survey/:id', component: SvaSurveyComponent, data: { breadcrumb: 'Survey Questions' } },
            { path: 'create', component: SvaCreateComponent, data: { breadcrumb: 'Create Survey' } },
        ],
    },
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule],
})
export class SvaRoutingModule {}
