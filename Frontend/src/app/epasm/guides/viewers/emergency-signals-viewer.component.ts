import { Component, OnInit } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { Signal, SignalSearch } from 'src/app/models/signal';
import { SignalService } from 'src/app/signal/signal.service';
import { NzTableSearch } from 'src/app/utilities/nz-table.adapter';
import { defaultGuideSectionConfiguration } from 'src/app/models/types/guides.type';

@Component({
    selector: 'app-emergency-signals-viewer',
    templateUrl: './emergency-signals-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class EmergencySignalsViewerComponent extends BaseSectionViewerComponent implements OnInit {
    signals: Signal[] = [];
    loading = false;

    constructor(private signalService: SignalService) {
        super();
    }

    ngOnInit(): void {
        this.loadSignals();

        if (!this.guideConfiguration) {
            this.guideConfiguration = defaultGuideSectionConfiguration;
        }
    }

    loadSignals(): void {
        if (!this.guide?.accountId) {
            return;
        }

        this.loading = true;
        const search = new NzTableSearch<SignalSearch>(new SignalSearch(), 'id');
        search.search.accountId = this.guide.accountId;

        this.signalService.getAllAtOnce(search).subscribe({
            next: response => {
                this.signals = response.data;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }
}
