import { Component, ElementRef, ViewChild, inject } from '@angular/core';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { SafetyCommitteeMinute } from 'src/app/models/safety-committee-minute';

@Component({
    templateUrl: './minute-view.component.html',
    styles: [
        `
            dl {
                font-weight: 700;
                margin-bottom: 0.125rem;
            }
            dd {
                margin-bottom: 1rem;
            }
            @media print {
                body * {
                    visibility: hidden;
                }
                #footer {
                    visibility: hidden;
                }
                #printSection,
                #printSection * {
                    visibility: visible;
                }
                #printSection {
                    position: absolute;
                    left: 0;
                    top: 0;
                }
            }
        `,
    ],
})
export class MinuteViewComponent {
    @ViewChild('printContent') printContent!: ElementRef;
    readonly nzModalData: { minute: SafetyCommitteeMinute } = inject(NZ_MODAL_DATA);

    constructor(private modalRef: NzModalRef) {}

    print(): void {
        window.print();
    }

    close(): void {
        this.modalRef.close();
    }
}
