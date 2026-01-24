import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzAlertModule } from 'ng-zorro-antd/alert';
import { NzResultModule } from 'ng-zorro-antd/result';

import { GuestComponent } from './guest.component';
import { GuestJoinComponent } from './guest-join.component';
import { GuestService } from './guest.service';
import { EventsModule } from '../events/events.module';

const routes = [
    {
        path: '',
        component: GuestComponent,
        children: [
            {
                path: 'emergency-events/join/:joinCode',
                component: GuestJoinComponent,
            },
        ],
    },
];

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(routes),
        FormsModule,
        ReactiveFormsModule,
        NzButtonModule,
        NzFormModule,
        NzIconModule,
        NzInputModule,
        NzModalModule,
        NzNotificationModule,
        NzCardModule,
        NzSpinModule,
        NzAlertModule,
        NzResultModule,
        EventsModule,
    ],
    declarations: [GuestComponent, GuestJoinComponent],
    providers: [GuestService],
})
export class GuestModule {}
