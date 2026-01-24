import { Component, ElementRef, ViewChild, inject } from '@angular/core';
import { differenceInMinutes } from 'date-fns';
import { NZ_MODAL_DATA, NzModalRef } from 'ng-zorro-antd/modal';
import { DrillRecord } from 'src/app/models/drill-record';

@Component({
    templateUrl: './drill-view.component.html',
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
export class DrillViewComponent {
    @ViewChild('printContent') printContent!: ElementRef;
    readonly nzModalData: { drillRecord: DrillRecord } = inject(NZ_MODAL_DATA);
    calculatedDuration = 0;
    calculatedTimeTo50Feet = 0;
    isFireDrill = false;

    constructor(private modalRef: NzModalRef) {
        this.isFireDrill = this.nzModalData.drillRecord.drillType?.groupName === 'Fire';
        this.calculatedDuration =
            this.nzModalData.drillRecord.startTime && this.nzModalData.drillRecord.endTime
                ? differenceInMinutes(this.nzModalData.drillRecord.endTime, this.nzModalData.drillRecord.startTime)
                : 0;
        this.calculatedTimeTo50Feet =
            this.nzModalData.drillRecord.startTime && this.nzModalData.drillRecord.timeTo50Feet
                ? differenceInMinutes(this.nzModalData.drillRecord.timeTo50Feet, this.nzModalData.drillRecord.startTime)
                : 0;
    }

    print(): void {
        window.print();
    }

    close(): void {
        this.modalRef.close();
    }
}
