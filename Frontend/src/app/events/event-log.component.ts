import { Component, OnInit, Input } from '@angular/core';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { NzMessageService } from 'ng-zorro-antd/message';
import { EmergencyEventLog, EmergencyEventLogSearch } from '../models/emergency-event-log';
import { EmergencyEventLogService } from './emergency-event-log.service';
import { NzTableSearch } from '../utilities/nz-table.adapter';
import { format, formatISO } from 'date-fns';
import { Assert } from '../utilities/assert';

@Component({
    selector: 'app-event-log',
    templateUrl: './event-log.component.html',
    styleUrls: ['./event-log.component.less'],
})
export class EventLogComponent implements OnInit {
    @Input() eventId!: number;
    @Input() canCreateUpdateForms = false;

    logs: (EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog })[] = [];
    loading = false;
    defaultOpenValue = new Date(new Date().setHours(0, 0, 0, 0)); // Current date with 00:00:00

    constructor(
        private modal: NzModalRef,
        private modalService: NzModalService,
        private messageService: NzMessageService,
        private emergencyEventLogService: EmergencyEventLogService
    ) {
        const data = this.modal.getConfig().nzData || {};
        this.eventId = data.eventId;
        this.canCreateUpdateForms = data.canCreateUpdateForms || false;
    }

    private tableSearch!: NzTableSearch<EmergencyEventLogSearch>;

    ngOnInit(): void {
        this.setupTableSearch();
        this.refresh().then(() => {
            // Add a small delay to ensure the refresh is complete
            if (this.canCreateUpdateForms) {
                setTimeout(() => this.addNewLog(), 100);
            }
        });
    }

    private setupTableSearch(): void {
        this.tableSearch = new NzTableSearch<EmergencyEventLogSearch>(new EmergencyEventLogSearch(), 'date');
        this.tableSearch.search.eventId = this.eventId;
    }

    private loadLogs(): Promise<void> {
        if (!this.eventId) return Promise.resolve();

        this.loading = true;

        return new Promise((resolve, reject) => {
            this.emergencyEventLogService.getAllAtOnce(this.tableSearch).subscribe({
                next: response => {
                    this.logs = (response.data || [])
                        .map(log => ({
                            ...log,
                            editing: false,
                            originalData: { ...log },
                        }))
                        .sort((a, b) => {
                            // First sort by date
                            const dateA = new Date(a.date);
                            const dateB = new Date(b.date);
                            if (dateA.getTime() !== dateB.getTime()) {
                                return dateA.getTime() - dateB.getTime();
                            }
                            // If dates are equal, sort by time (ensure both are strings)
                            const timeA = String(a.time || '');
                            const timeB = String(b.time || '');
                            return timeA.localeCompare(timeB);
                        });
                    this.loading = false;
                    resolve();
                },
                error: error => {
                    console.error('Error loading logs:', error);
                    this.messageService.error('Failed to load event logs');
                    this.loading = false;
                    reject(error);
                },
            });
        });
    }

    refresh(): Promise<void> {
        return this.loadLogs();
    }

    addNewLog(): void {
        if (!this.canCreateUpdateForms) return;

        // Check if there's already a new log being edited
        const existingNewLog = this.logs.find(log => log.id === 0 && log.editing);
        if (existingNewLog) {
            return; // Don't allow adding another new log while one is being edited
        }

        const now = new Date();
        const newLog: EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog } = {
            id: 0,
            eventId: this.eventId,
            date: now,
            time: '',
            event: '',
            editing: true,
            originalData: undefined,
            createdBy: 0,
            createdDate: now,
            updatedBy: undefined,
            updatedDate: undefined,
            deletedBy: undefined,
            deletedDate: undefined,
        };

        this.logs.push(newLog);
    }

    editLog(log: EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog }): void {
        if (!this.canCreateUpdateForms || log.editing) return;

        log.originalData = { ...log };
        log.editing = true;
    }

    onTabKeyPressed(event: Event, log: EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog }): void {
        // Prevent default tab behavior
        event.preventDefault();

        // Save current log and continue to next
        this.saveLogAndContinue(log);
    }

    saveLogAndContinue(log: EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog }): void {
        this.saveLogInternal(log, true);
    }

    saveLog(log: EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog }): void {
        this.saveLogInternal(log, false);
    }

    private saveLogInternal(
        log: EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog },
        continueToNext = false
    ): void {
        if (!log.date || !log.time || !log.event?.trim()) {
            this.messageService.warning('Please fill in all required fields');
            return;
        }

        this.loading = true;
        const logData: any = {
            id: log.id,
            eventId: this.eventId,
            date: formatISO(log.date, { representation: 'date' }) + 'T00:00:00Z',
            time: Assert.isDate(log.time as never) ? format(log.time as never, 'HH:mm:00') : log.time,
            event: log.event.trim(),
            createdBy: log.createdBy,
            createdDate: log.createdDate,
            updatedBy: log.updatedBy,
            updatedDate: log.updatedDate,
            deletedBy: log.deletedBy,
            deletedDate: log.deletedDate,
        };

        if (log.id === 0) {
            // Create new log
            this.emergencyEventLogService.create(logData).subscribe({
                next: () => {
                    this.messageService.success('Log entry created successfully');
                    this.loading = false;
                    if (continueToNext) {
                        this.refresh().then(() => {
                            // Add a small delay to ensure the refresh is complete
                            setTimeout(() => this.addNewLog(), 100);
                        });
                    } else {
                        this.refresh();
                    }
                },
                error: error => {
                    console.error('Error creating log:', error);
                    this.messageService.error('Failed to create log entry');
                    this.loading = false;
                },
            });
        } else {
            // Update existing log
            this.emergencyEventLogService.update(log.id, logData).subscribe({
                next: () => {
                    this.messageService.success('Log entry updated successfully');
                    this.loading = false;
                    if (continueToNext) {
                        this.refresh().then(() => {
                            // Add a small delay to ensure the refresh is complete
                            setTimeout(() => this.addNewLog(), 100);
                        });
                    } else {
                        this.refresh();
                    }
                },
                error: error => {
                    console.error('Error updating log:', error);
                    this.messageService.error('Failed to update log entry');
                    this.loading = false;
                },
            });
        }
    }

    cancelEdit(log: EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog }): void {
        if (log.id === 0) {
            // Remove new unsaved log
            const index = this.logs.indexOf(log);
            if (index > -1) {
                this.logs.splice(index, 1);
            }
        } else if (log.originalData) {
            // Restore original data
            Object.assign(log, log.originalData);
            log.editing = false;
            log.originalData = undefined;
        }
    }

    deleteLog(log: EmergencyEventLog & { editing?: boolean; originalData?: EmergencyEventLog }): void {
        this.modalService.confirm({
            nzTitle: 'Confirm Delete',
            nzContent: 'Are you sure you want to delete this log entry?',
            nzOkText: 'Yes, Delete',
            nzOkType: 'primary',
            nzOkDanger: true,
            nzCancelText: 'Cancel',
            nzOnOk: () => {
                if (log.id === 0) {
                    // Remove unsaved new log
                    const index = this.logs.indexOf(log);
                    if (index > -1) {
                        this.logs.splice(index, 1);
                    }
                } else {
                    // Delete existing log
                    this.loading = true;
                    this.emergencyEventLogService.delete(log.id).subscribe({
                        next: () => {
                            this.messageService.success('Log entry deleted successfully');
                            this.loading = false;
                            this.refresh();
                        },
                        error: error => {
                            console.error('Error deleting log:', error);
                            this.messageService.error('Failed to delete log entry');
                            this.loading = false;
                        },
                    });
                }
            },
        });
    }

    closeModal(): void {
        this.modal.destroy();
    }
}
