import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormatPurePipeModule } from 'ngx-date-fns';
import { NzButtonModule } from 'ng-zorro-antd/button';
import { DirectiveModule } from '../shared/directives/directive.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NzFormModule } from 'ng-zorro-antd/form';
import { NzInputModule } from 'ng-zorro-antd/input';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { ComponentsModule } from '../shared/components/components.module';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { ChangePasswordComponent } from './change-password.component';
import { NzDividerModule } from 'ng-zorro-antd/divider';
import { ProfileComponent } from './profile.component';

@NgModule({
    imports: [
        CommonModule,
        FormatPurePipeModule,
        FormsModule,
        ReactiveFormsModule,
        NzFormModule,
        NzInputModule,
        NzSelectModule,
        NzIconModule,
        NzButtonModule,
        NzDividerModule,
        DirectiveModule,
        ComponentsModule,
    ],
    declarations: [ChangePasswordComponent, ProfileComponent],
    providers: [],
    exports: [],
})
export class ProfileModule {}
