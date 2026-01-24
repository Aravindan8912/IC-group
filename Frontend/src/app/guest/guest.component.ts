import { Component } from '@angular/core';
import { DateTimeHelper } from '../utilities/date-time.helper';

@Component({
    templateUrl: './guest.component.html',
})
export class GuestComponent {
    get currentYear(): string {
        return DateTimeHelper.getYear();
    }
}
