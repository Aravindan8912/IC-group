import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { NzIconModule } from 'ng-zorro-antd/icon';

import { RealTimeNotificationService } from '../services/real-time-notification.service';
import { EventNotificationPopupComponent } from './event-notification-popup/event-notification-popup.component';
import { EventNotificationBarComponent } from './event-notification-bar/event-notification-bar.component';
import { RealTimeNotificationManagerComponent } from './real-time-notification-manager/real-time-notification-manager.component';

@NgModule({
    declarations: [EventNotificationPopupComponent, EventNotificationBarComponent, RealTimeNotificationManagerComponent],
    imports: [CommonModule, RouterModule, NzModalModule, NzButtonModule, NzTagModule, NzBadgeModule, NzIconModule],
    exports: [EventNotificationPopupComponent, EventNotificationBarComponent, RealTimeNotificationManagerComponent],
    providers: [RealTimeNotificationService],
})
export class RealTimeNotificationsModule {}
