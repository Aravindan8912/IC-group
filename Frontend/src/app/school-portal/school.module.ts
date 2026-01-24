import { NgModule } from '@angular/core';

import { SchoolComponent } from './school.component';
import { CommonModule } from '@angular/common';
import { SchoolRoutingModule } from './school-routing.module';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzBreadCrumbModule } from 'ng-zorro-antd/breadcrumb';
import { AccountModule } from '../account/account.module';
import { RosterModule } from '../roster/roster.module';
import { SafetyCommitteeModule } from '../safety-committee/safety-committee.module';
import { DrillsModule } from '../drills/drills.module';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { FormsModule } from '@angular/forms';
import { BellScheduleModule } from '../bell-schedule/bell-schedule.module';
import { ClientsModule } from '../clients/clients.module';
import { MapsModule } from '../maps/maps.module';
import { SertModule } from '../sert/sert.module';
import { TrainingModule } from '../training/training.module';
import { ProfileModule } from '../profile/profile.module';
import { SchoolContainerComponent } from './school-container.component';
import { ReportsModule } from '../reports/reports.module';
import { EmergencyNumberModule } from '../emergency-number/emergency-number.module';
import { SignalModule } from '../signal/signal.module';
import { SafetyStarModule } from '../safety-star/safety-star.module';
import { EpasmModule } from '../epasm/epasm.module';
import { EventsModule } from '../events/events.module';
import { RealTimeNotificationsModule } from '../shared/components/real-time-notifications.module';
import { LocationModule } from '../location/location.module';

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        SchoolRoutingModule,
        NzMenuModule,
        NzInputModule,
        NzSelectModule,
        NzBreadCrumbModule,
        NzTabsModule,
        ClientsModule,
        AccountModule,
        RosterModule,
        SafetyCommitteeModule,
        DrillsModule,
        BellScheduleModule,
        MapsModule,
        EmergencyNumberModule,
        SignalModule,
        SertModule,
        TrainingModule,
        ProfileModule,
        ReportsModule,
        SafetyStarModule,
        EpasmModule,
        EventsModule,
        RealTimeNotificationsModule,
        LocationModule,
    ],
    exports: [],
    declarations: [SchoolComponent, SchoolContainerComponent],
    providers: [],
})
export class SchoolModule {}
