import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { RouterModule } from "@angular/router";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { NgxsModule } from "@ngxs/store";
import { NzButtonModule } from "ng-zorro-antd/button";
import { NzFormModule } from "ng-zorro-antd/form";
import { NzIconModule } from "ng-zorro-antd/icon";
import { NzInputModule } from "ng-zorro-antd/input";
import { NzNotificationModule } from "ng-zorro-antd/notification";
import { NzPopconfirmModule } from "ng-zorro-antd/popconfirm";
import { NzTableModule } from "ng-zorro-antd/table";
import { NzTagModule } from "ng-zorro-antd/tag";
import { FormatPurePipeModule } from "ngx-date-fns";
import { NgxMaskDirective } from "ngx-mask";
import { ComponentsModule } from "../shared/components/components.module";
import { DirectiveModule } from "../shared/directives/directive.module";
import { SearchesState } from "../shared/states/search.state";
import { PlansComponent } from "./plans.component";
import { PlansService } from "./plans.service";
import { NzDividerModule } from "ng-zorro-antd/divider";
import { PipesModule } from "../shared/pipes/pipes.module";
import { PlansListComponent } from "./plans-list.component";
import { PlansAddComponent } from "./plans-add.component";
import { PlansEditComponent } from "./plans-edit.component";
import { NzSelectModule } from "ng-zorro-antd/select";
import { NzInputNumberModule } from "ng-zorro-antd/input-number";
import { AccountModule } from "../account/account.module";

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
        NzSelectModule,
        NzInputNumberModule,
        NgxMaskDirective,
        FormatPurePipeModule,
        DirectiveModule,
        ComponentsModule,
        PipesModule,
        AccountModule,
        NgxsModule.forFeature([SearchesState]),
    ],
    exports: [],
    declarations: [
        PlansComponent,
        PlansListComponent,
        PlansAddComponent,
        PlansEditComponent,
    ],
    providers: [PlansService],
})
export class PlansModule {} 