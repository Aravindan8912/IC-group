import { Component } from '@angular/core';
import { DateTimeHelper } from '../utilities/date-time.helper';

@Component({
    templateUrl: './auth.component.html',
})
export class AuthComponent {
    get currentYear(): string {
        return DateTimeHelper.getYear();
    }
}
