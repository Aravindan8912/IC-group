import { Component, OnInit } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';
import { ResourceFormComponent } from './resource-form.component';
import { Resource } from '../models/resource';
import { ResourceService } from '../shared/services/resource.service';
import { ResourceModalData } from '../models/types/calendar.type';

@Component({
    templateUrl: './resources-list.component.html',
})
export class ResourcesListComponent implements OnInit {
    resources: Resource[] = [];

    constructor(
        private service: ResourceService,
        private modalService: NzModalService
    ) {}

    ngOnInit(): void {
        this.refresh();
    }

    refresh(): void {
        this.service.getAll().subscribe((resources: Resource[]) => {
            this.resources = resources;
        });
    }

    addEditResource(resource: Resource | null = null): void {
        const modalRef = this.modalService.create<ResourceFormComponent, ResourceModalData>({
            nzTitle: resource ? 'Edit Resource Record' : 'Add Resource Record',
            nzContent: ResourceFormComponent,
            nzData: { resource: resource },
            nzFooter: null,
        });
        modalRef.afterClose.subscribe((resource: Resource | undefined) => {
            if (!resource) {
                return;
            }
            this.refresh();
        });
    }
}
