import { Component, Input } from '@angular/core';
import { AccountUser } from '../models/account-user';
import { Roles } from '../models/helpers/role.helper';

@Component({
    selector: 'app-account-user-view',
    templateUrl: './account-user-view.component.html',
})
export class AccountUserViewComponent {
    @Input() accountUser: AccountUser | null | undefined = null;
    @Input() showTitle = false;
    @Input() topMargin = '6';

    getRoleName(roleId: number): string {
        return Roles[roleId];
    }
}
