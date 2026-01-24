import { Component, Input, OnInit } from '@angular/core';
import { Select } from '@ngxs/store';
import { AccountState, AccountStateModel } from './account.state';
import { Observable } from 'rxjs';
import { getAccountStatusSections } from './account.helper';

@Component({
    selector: 'app-account-status',
    templateUrl: './account-status.component.html',
})
export class AccountStatusComponent implements OnInit {
    @Input() size: 'small' | 'large' = 'large';
    @Select(AccountState) accountStateModel$!: Observable<AccountStateModel>;
    sections: { status: boolean; label: string; route: string }[] = [];

    ngOnInit() {
        this.accountStateModel$.subscribe((accountStateModel: AccountStateModel) => {
            this.sections = getAccountStatusSections(accountStateModel);
            if (this.size === 'large') {
                // If large its displayed in the walkthrough page. Then add .. to all the routes in sections
                this.sections.forEach(s => {
                    s.route = `../${s.route}`;
                });
            }
        });
    }
}
