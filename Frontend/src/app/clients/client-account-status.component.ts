import { Component, Input, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { Select } from '@ngxs/store';
import { AccountStateModel, ClientState } from '../account/account.state';
import { getClientStatusSections } from './client.helper';

@Component({
    selector: 'app-client-account-status',
    templateUrl: './client-account-status.component.html',
})
export class ClientAccountStatusComponent implements OnInit {
    @Input() size: 'small' | 'large' = 'large';
    @Select(ClientState) clientStateModel$!: Observable<AccountStateModel>;
    sections: { status: boolean; label: string; route: string }[] = [];

    ngOnInit() {
        this.clientStateModel$.subscribe((accountStateModel: AccountStateModel) => {
            this.sections = getClientStatusSections(accountStateModel);
            if (this.size === 'large') {
                // If large its displayed in the walkthrough page. Then add .. to all the routes in sections
                this.sections.forEach(s => {
                    s.route = `../${s.route}`;
                });
            }
        });
    }
}
