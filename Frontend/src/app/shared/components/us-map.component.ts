/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnInit } from '@angular/core';
import * as d3 from 'd3';
import * as topojson from 'topojson-client';
import usMapData from '../../../assets/us-states.json';
import { StateService } from '../services/state.service';
import { LawService } from '../services/law.service';
import { ResourceService } from '../services/resource.service';
import { forkJoin } from 'rxjs';
import { State } from 'src/app/models/state';
import { Law } from 'src/app/models/law';
import { Resource } from 'src/app/models/resource';
import { IFilePathDto } from 'src/app/models/file';
import { FileHelper } from 'src/app/utilities/file.helper';
import { SaveAsHelper } from 'src/app/utilities/save-as.helper';

/*
 * Map Path: https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json
 */

@Component({
    selector: 'app-us-map',
    templateUrl: './us-map.component.html',
})
export class UsMapComponent implements OnInit {
    private svg!: any;
    private path!: any;
    private state!: any;

    usStates: State[] = [];
    laws: Law[] = [];
    resources: Resource[] = [];
    selectedState: State | null | undefined = null;

    constructor(
        private stateService: StateService,
        private lawService: LawService,
        private resourceService: ResourceService
    ) {}

    ngOnInit(): void {
        this.stateService.getAll().subscribe(usStates => {
            this.usStates = usStates;
            this.checkDataAndInitializeMap();
        });

        this.lawService.getAll().subscribe(laws => {
            this.laws = laws;
        });

        this.resourceService.getAll().subscribe(resources => {
            this.resources = resources;
        });
    }

    private checkDataAndInitializeMap(): void {
        if (this.usStates.length > 0 && !this.svg) {
            this.createSvg();
            this.drawMap();
        }
    }

    onStateChange(currentState: State | null): void {
        console.log(currentState);
        this.updateStateColor(currentState);
    }

    filteredLaws(): Law[] {
        return this.selectedState ? this.laws.filter(l => l.stateAbbr === this.selectedState?.abbr || '') : this.laws;
    }

    filteredResources(): Resource[] {
        return this.selectedState ? this.resources.filter(r => r.stateAbbr === this.selectedState?.abbr || '') : this.resources;
    }

    onDownloadFile(attachmentPath: string): void {
        this.lawService.getLawFile({ path: attachmentPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(attachmentPath) || 'attachment');
        });
    }

    private createSvg(): void {
        this.svg = d3.select('div#us-map').append('svg').attr('width', 960).attr('height', 600);
    }

    private drawMap(): void {
        const projection = d3.geoAlbersUsa().scale(1300).translate([487.5, 305]);
        this.path = d3.geoPath().projection(projection);
        const g = this.svg.append('g');

        // Draw state paths
        g.selectAll('path')
            .data((topojson.feature(usMapData as any, (usMapData as any).objects.states) as any).features)
            .enter()
            .append('path')
            .attr('d', this.path)
            .attr('class', 'state')
            .attr('id', (d: any) => {
                const state = this.usStates.find(s => s.name === d.properties.name);
                return `state-${state?.abbr || d.properties.name}`;
            })
            .on('click', (event: any) => {
                const stateName = event.srcElement.__data__.properties.name;
                this.selectedState = this.usStates.find(s => s.name === stateName);
                console.log(event.srcElement.__data__.properties.name);
                this.updateStateColor(this.selectedState);
            });

        // Draw state names
        g.selectAll('text')
            .data((topojson.feature(usMapData as any, (usMapData as any).objects.states) as any).features)
            .enter()
            .append('text')
            .attr('x', (d: any) => this.path.centroid(d)[0])
            .attr('y', (d: any) => this.path.centroid(d)[1])
            .attr('text-anchor', 'middle')
            .attr('font-size', '10px')
            .attr('font-weight', '700')
            .attr('fill', 'black')
            .attr('cursor', 'pointer')
            .text((d: any) => {
                const state = this.usStates.find(s => s.name === d.properties.name);
                return state?.abbr || '';
            })
            .on('click', (event: any) => {
                const stateName = event.srcElement.__data__.properties.name;
                this.selectedState = this.usStates.find(s => s.name === stateName);
                console.log(event.srcElement.__data__.properties.name);
                this.updateStateColor(this.selectedState);
            });
    }

    private updateStateColor(state: State | null | undefined): void {
        // Reset all states' fill
        this.svg.selectAll('path.state').style('fill', '');

        if (!state) {
            return;
        }
        // Set the selected state's fill
        const stateId = `state-${state.abbr}`;
        this.svg.select(`#${stateId}`).style('fill', '#1890ff');
    }
}
