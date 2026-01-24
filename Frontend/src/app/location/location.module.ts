import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgxsModule } from '@ngxs/store';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { NgxMaskDirective } from 'ngx-mask';
import { ComponentsModule } from '../shared/components/components.module';
import { DirectiveModule } from '../shared/directives/directive.module';
import { SearchesState } from '../shared/states/search.state';
import { LocationComponent } from './location.component';
import { LocationService } from './location.service';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { PipesModule } from '../shared/pipes/pipes.module';
import { LocationListComponent } from './location-list.component';
import { LocationAddComponent } from './location-add.component';
import { LocationEditComponent } from './location-edit.component';
import { AccountModule } from '../account/account.module';
import { LocationImportComponent } from './location-import.component';
import { LocationAutogenerateComponent } from './location-autogenerate.component';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzStepsModule } from 'ng-zorro-antd/steps';
import { NzRadioModule } from 'ng-zorro-antd/radio';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { MapService } from '../maps/map.service';

@NgModule({
    imports: [
        CommonModule,
        ReactiveFormsModule,
        FormsModule,
        RouterModule,
        NzTableModule,
        NzButtonModule,
        NzTagModule,
        NzFormModule,
        NzInputModule,
        NzIconModule,
        NzPopconfirmModule,
        NzNotificationModule,
        NzDividerModule,
        NzDropDownModule,
        NzSpinModule,
        NzStepsModule,
        NzRadioModule,
        NzEmptyModule,
        NgxMaskDirective,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        PipesModule,
        NgxsModule.forFeature([SearchesState]),
        AccountModule,
    ],
    exports: [],
    declarations: [
        LocationComponent,
        LocationListComponent,
        LocationAddComponent,
        LocationEditComponent,
        LocationImportComponent,
        LocationAutogenerateComponent,
    ],
    providers: [LocationService, MapService],
})
export class LocationModule {}
