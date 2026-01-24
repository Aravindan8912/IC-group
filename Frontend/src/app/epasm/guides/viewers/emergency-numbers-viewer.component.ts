import { Component, OnInit } from '@angular/core';
import { BaseSectionViewerComponent } from './base-section-viewer.component';
import { EmergencyNumber, EmergencyNumberSearch } from 'src/app/models/emergency-number';
import { EmergencyNumberService } from 'src/app/emergency-number/emergency-number.service';
import { NzTableSearch } from 'src/app/utilities/nz-table.adapter';
import { defaultGuideSectionConfiguration } from 'src/app/models/types/guides.type';

@Component({
    selector: 'app-emergency-numbers-viewer',
    templateUrl: './emergency-numbers-viewer.component.html',
    styleUrls: ['./section-viewer.less'],
})
export class EmergencyNumbersViewerComponent extends BaseSectionViewerComponent implements OnInit {
    emergencyNumbers: EmergencyNumber[] = [];
    loading = false;

    constructor(private emergencyNumberService: EmergencyNumberService) {
        super();
    }

    ngOnInit(): void {
        this.loadEmergencyNumbers();

        if (!this.guideConfiguration) {
            this.guideConfiguration = defaultGuideSectionConfiguration;
        }
    }

    loadEmergencyNumbers(): void {
        if (!this.guide?.accountId) {
            return;
        }

        this.loading = true;
        const search = new NzTableSearch<EmergencyNumberSearch>(new EmergencyNumberSearch(), 'sort_order');
        search.search.accountId = this.guide.accountId;
        search.search.records = 'active';

        this.emergencyNumberService.getAllAtOnce(search).subscribe({
            next: response => {
                this.emergencyNumbers = response.data;
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }
}
