import { Component, ElementRef, ViewChild, inject } from '@angular/core';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { Training } from 'src/app/models/training';

@Component({
    templateUrl: './training-view.component.html',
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
export class TrainingViewComponent {
    @ViewChild('printContent') printContent!: ElementRef;
    readonly nzModalData: { training: Training } = inject(NZ_MODAL_DATA);

    constructor(private modalRef: NzModalRef) {}

    print(): void {
        window.print();
    }

    close(): void {
        this.modalRef.close();
    }
}
