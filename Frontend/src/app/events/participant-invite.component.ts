import { Component, OnInit, OnDestroy, Output, EventEmitter } from '@angular/core';
import { FormGroup, FormControl, AbstractControl, ValidationErrors } from '@angular/forms';
import { Subject, Subscription, takeUntil, debounceTime, distinctUntilChanged, switchMap, of } from 'rxjs';
import { AccountUser, AccountUserSearch } from '../models/account-user';
import { User } from '../models/user';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import { RosterService } from '../roster/roster.service';
import { EmergencyEventService } from './emergency-event.service';
import { NzModalRef } from 'ng-zorro-antd/modal';
import { NzNotificationService } from 'ng-zorro-antd/notification';

@Component({
    selector: 'app-participant-invite',
    templateUrl: './participant-invite.component.html',
})
export class ParticipantInviteComponent implements OnInit, OnDestroy {
    @Output() userSelected = new EventEmitter<User>();

    searchValue = '';
    searchResults: AccountUser[] = [];
    tableSearchAU = new NzTableSearch<AccountUserSearch>(new AccountUserSearch(), 'u.name');

    inviteForm: FormGroup;
    isInviting = false;

    private accountId!: number;
    private eventId!: number;
    private searchSubject = new Subject<string>();
    private searchSubscription: Subscription | null = null;
    private readonly destroy$ = new Subject<void>();

    constructor(
        private rosterService: RosterService,
        private emergencyEventService: EmergencyEventService,
        private notificationService: NzNotificationService,
        private nzModalRef: NzModalRef
    ) {
        const modalData = this.nzModalRef.getConfig().nzData;
        this.accountId = modalData.accountId || 0;
        this.eventId = modalData.eventId || 0;

        this.inviteForm = new FormGroup({
            emailAddresses: new FormControl('', [this.multipleEmailValidator]),
        });
    }

    ngOnInit(): void {
        this.setupSearchSubscription();
    }

    ngOnDestroy(): void {
        if (this.searchSubscription) {
            this.searchSubscription.unsubscribe();
            this.searchSubscription = null;
        }

        this.destroy$.next();
        this.destroy$.complete();
    }

    private setupSearchSubscription(): void {
        this.tableSearchAU.search.accountId = this.accountId;
        this.searchSubscription = this.searchSubject
            .pipe(
                takeUntil(this.destroy$),
                debounceTime(300),
                distinctUntilChanged(),
                switchMap(searchTerm => {
                    if (!searchTerm || !searchTerm.trim() || !this.accountId) {
                        return of({ data: [] });
                    }

                    this.tableSearchAU.search.value = searchTerm.trim();
                    return this.rosterService.getAllAtOnce(this.tableSearchAU);
                })
            )
            .subscribe(response => {
                this.searchResults = response.data || [];
            });
    }

    onSearchValueChange(value: string): void {
        this.searchSubject.next(value);
    }

    addUserToEvent(user: User, clickEvent: Event): void {
        clickEvent.stopPropagation();
        this.userSelected.emit(user);
    }

    closeModal(): void {
        this.nzModalRef.close();
    }

    multipleEmailValidator = (control: AbstractControl): ValidationErrors | null => {
        const value = control.value;
        if (!value || !value.trim()) {
            return null;
        }

        const emails = this.parseEmailAddresses(value);
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const invalidEmails = emails.filter(email => !emailPattern.test(email));

        if (invalidEmails.length > 0) {
            return {
                invalidEmails: {
                    message: `Invalid email addresses: ${invalidEmails.join(', ')}`,
                    invalidEmails,
                },
            };
        }

        if (emails.length === 0) {
            return {
                noEmails: {
                    message: 'Please enter at least one email address',
                },
            };
        }

        return null;
    };

    private parseEmailAddresses(value: string): string[] {
        if (!value || !value.trim()) {
            return [];
        }

        return value
            .split(/[,\n]/)
            .map(email => email.trim())
            .filter(email => email.length > 0);
    }

    get emailAddressesControl(): FormControl {
        return this.inviteForm.get('emailAddresses') as FormControl;
    }

    get emailValidationError(): string {
        const control = this.emailAddressesControl;
        if (control.errors && control.touched) {
            if (control.errors['invalidEmails']) {
                return control.errors['invalidEmails'].message;
            }
            if (control.errors['noEmails']) {
                return control.errors['noEmails'].message;
            }
        }
        return '';
    }

    getValidEmailCount(): number {
        const control = this.emailAddressesControl;
        if (!control.value || control.errors) {
            return 0;
        }
        return this.parseEmailAddresses(control.value).length;
    }

    inviteByEmails(): void {
        const control = this.emailAddressesControl;

        if (control.invalid || !control.value?.trim()) {
            control.markAsTouched();
            return;
        }

        const emails = this.parseEmailAddresses(control.value);
        if (emails.length === 0) {
            return;
        }

        this.isInviting = true;
        this.emergencyEventService
            .inviteGuest(this.eventId, emails)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: response => {
                    this.isInviting = false;
                    this.notificationService.success(`Successfully sent invitations to ${emails.length} recipients`, '', { nzKey: 'key' });
                    this.inviteForm.reset();
                },
                error: error => {
                    this.isInviting = false;
                    this.notificationService.error('Failed to send invitations. Please try again.', '', { nzKey: 'key' });
                    console.error('Invitation error:', error);
                },
            });
    }
}
