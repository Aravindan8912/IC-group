import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzInputNumberModule } from 'ng-zorro-antd/input-number';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { ComponentsModule } from '../shared/components/components.module';
import { SISListComponent } from './sis-list.component';
import { SISFormComponent } from './sis-form.component';
import { SISService } from './sis.service';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        RouterModule,
        NzButtonModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzTableModule,
        NzTagModule,
        NzIconModule,
        NzToolTipModule,
        NzSpinModule,
        NzAlertModule,
        NzEmptyModule,
        NzInputNumberModule,
        NzModalModule,
        NzGridModule,
        ComponentsModule,
    ],
    declarations: [
        SISListComponent,
        SISFormComponent,
    ],
    providers: [SISService],
    exports: [
        SISListComponent,
        SISFormComponent,
    ],
})
export class SISModule {}

