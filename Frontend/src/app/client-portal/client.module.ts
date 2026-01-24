import { NgModule } from '@angular/core';

import { ClientComponent } from './client.component';
import { CommonModule } from '@angular/common';
import { ClientRoutingModule } from './client-routing.module';
import { TeamModule } from '../icgroup-team/team.module';
import { NzMenuModule } from 'ng-zorro-antd/menu';
import { NzBreadCrumbModule } from 'ng-zorro-antd/breadcrumb';
import { AccountModule } from '../account/account.module';
import { RosterModule } from '../roster/roster.module';
import { SafetyCommitteeModule } from '../safety-committee/safety-committee.module';
import { DrillsModule } from '../drills/drills.module';
import { BellScheduleModule } from '../bell-schedule/bell-schedule.module';
import { ClientsModule } from '../clients/clients.module';
import { EmergencyNumberModule } from '../emergency-number/emergency-number.module';
import { SignalModule } from '../signal/signal.module';
import { SertModule } from '../sert/sert.module';
import { MapsModule } from '../maps/maps.module';
import { TrainingModule } from '../training/training.module';
import { LawsModule } from '../laws/laws.module';
import { ProfileModule } from '../profile/profile.module';
import { PlansModule } from '../plans/plans.module';

@NgModule({
    imports: [
        CommonModule,
        ClientRoutingModule,
        NzMenuModule,
        NzBreadCrumbModule,
        TeamModule,
        ClientsModule,
        AccountModule,
        RosterModule,
        SafetyCommitteeModule,
        DrillsModule,
        TrainingModule,
        BellScheduleModule,
        EmergencyNumberModule,
        SignalModule,
        SertModule,
        MapsModule,
        LawsModule,
        ProfileModule,
        PlansModule,
    ],
    exports: [],
    declarations: [ClientComponent],
    providers: [],
})
export class ClientModule {}
