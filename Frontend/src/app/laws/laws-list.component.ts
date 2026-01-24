import { Component, OnInit } from '@angular/core';
import { NzModalService } from 'ng-zorro-antd/modal';
import { LawFormComponent } from './law-form.component';
import { Law } from '../models/law';
import { LawService } from '../shared/services/law.service';
import { LawModalData } from '../models/types/calendar.type';
import { IFilePathDto } from '../models/file';
import { FileHelper } from '../utilities/file.helper';
import { SaveAsHelper } from '../utilities/save-as.helper';

@Component({
    templateUrl: './laws-list.component.html',
})
export class LawsListComponent implements OnInit {
    laws: Law[] = [];

    constructor(
        private service: LawService,
        private modalService: NzModalService
    ) {}

    ngOnInit(): void {
        this.refresh();
    }

    refresh(): void {
        this.service.getAll().subscribe((laws: Law[]) => {
            this.laws = laws;
        });
    }

    addEditLaw(law: Law | null = null): void {
        const modalRef = this.modalService.create<LawFormComponent, LawModalData>({
            nzTitle: law ? 'Edit Law & Regulation Record' : 'Add Law & Regulation Record',
            nzContent: LawFormComponent,
            nzData: { law: law },
            nzFooter: null,
        });
        modalRef.afterClose.subscribe((training: Law | undefined) => {
            if (!training) {
                return;
            }
            this.refresh();
        });
    }

    onDownloadFile(attachmentPath: string): void {
        this.service.getLawFile({ path: attachmentPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(attachmentPath) || 'attachment');
        });
    }
}
