import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzModalModule } from 'ng-zorro-antd/modal';
import { NzNotificationModule } from 'ng-zorro-antd/notification';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { DirectiveModule } from '../shared/directives/directive.module';
import { PipesModule } from '../shared/pipes/pipes.module';
import { EventsComponent } from './events.component';
import { EventListComponent } from './event-list.component';
import { LiveEventComponent } from './live-event.component';
import { LiveEventRequestComponent } from './live-event-request.component';
import { NzTabsModule } from 'ng-zorro-antd/tabs';
import { MapService } from '../maps/map.service';
import { PinDialogComponent } from './pin-dialog/pin-dialog.component';
import { PinDetailsComponent } from './pin-details/pin-details.component';
import { NzSpaceModule } from 'ng-zorro-antd/space';
import { ComponentsModule } from '../shared/components/components.module';
import { NzDatePickerModule } from 'ng-zorro-antd/date-picker';
import { NzSpinModule } from 'ng-zorro-antd/spin';
import { NzEmptyModule } from 'ng-zorro-antd/empty';
import { NzDropDownModule } from 'ng-zorro-antd/dropdown';
import { NzBadgeModule } from 'ng-zorro-antd/badge';
import { ScrollingModule } from '@angular/cdk/scrolling';
import { EmergencyEventService } from './emergency-event.service';
import { ChatComponent } from './chat/chat.component';
import { ActiveEventsModule } from '../active-events/active-events.module';
import { SertModule } from '../sert/sert.module';
import { InviteParticipantDialogComponent } from './invite-participant-dialog.component';
import { ParticipantListComponent } from './participant-list.component';
import { FillFormMenuComponent } from './fill-form-menu.component';
import { CreateFormMenuComponent } from './create-form-menu.component';
import { ReactiveFormsModule } from '@angular/forms';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { RosterModule } from '../roster/roster.module';
import { ParticipantInviteComponent } from './participant-invite.component';
import { EventLogComponent } from './event-log.component';
import { EmergencyEventLogService } from './emergency-event-log.service';
import { NzTimePickerModule } from 'ng-zorro-antd/time-picker';
import { NzMessageModule } from 'ng-zorro-antd/message';
import { NzToolTipModule } from 'ng-zorro-antd/tooltip';
import { NzUploadModule } from 'ng-zorro-antd/upload';
import { NzTreeModule } from 'ng-zorro-antd/tree';
import { PinFilterComponent } from './pin-filter.component';
import { ChatMessagesComponent } from './chat/chat-messages.component';
import { NzPopconfirmModule } from 'ng-zorro-antd/popconfirm';
import { PinImagePipe } from './chat/pin-image.pipe';
import { MediaViewerModalComponent } from './shared/media-viewer-modal/media-viewer-modal.component';
import { ChatInputComponent } from './shared/chat-input/chat-input.component';

@NgModule({
    imports: [
        CommonModule,
        RouterModule,
        FormsModule,
        ReactiveFormsModule,
        NzFormModule,
        NzTableModule,
        NzButtonModule,
        NzInputModule,
        NzDatePickerModule,
        NzIconModule,
        NzTagModule,
        NzNotificationModule,
        NzModalModule,
        NzTabsModule,
        NzSelectModule,
        NzSpaceModule,
        NzSpinModule,
        NzEmptyModule,
        NzDropDownModule,
        NzDividerModule,
        NzBadgeModule,
        NzTimePickerModule,
        NzMessageModule,
        NzToolTipModule,
        NzUploadModule,
        NzTreeModule,
        NzPopconfirmModule,
        ScrollingModule,
        PipesModule,
        DirectiveModule,
        FormatPurePipeModule,
        ComponentsModule,
        ActiveEventsModule,
        SertModule,
        RosterModule,
    ],
    exports: [],
    declarations: [
        EventsComponent,
        EventListComponent,
        LiveEventComponent,
        LiveEventRequestComponent,
        PinDialogComponent,
        PinDetailsComponent,
        ChatComponent,
        InviteParticipantDialogComponent,
        ParticipantListComponent,
        FillFormMenuComponent,
        CreateFormMenuComponent,
        ParticipantInviteComponent,
        EventLogComponent,
        PinFilterComponent,
        ChatMessagesComponent,
        PinImagePipe,
        MediaViewerModalComponent,
        ChatInputComponent,
    ],
    providers: [MapService, EmergencyEventService, EmergencyEventLogService],
})
export class EventsModule {}
