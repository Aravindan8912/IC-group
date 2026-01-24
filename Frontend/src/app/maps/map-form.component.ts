import { Component, OnInit, TemplateRef, ViewChild, inject } from '@angular/core';
import { FormGroup, FormBuilder, Validators, NgForm, NgModel } from '@angular/forms';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { MapService } from './map.service';
import { NZ_MODAL_DATA, NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { Map, MapModalData, MapType } from '../models/map';
import { State } from '../models/state';
import { StateService } from '../shared/services/state.service';
import * as urls from '../utilities/urls';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { FileHelper } from '../utilities/file.helper';
import { IFilePathDto } from '../models/file';
import { MapTypeService } from '../shared/services/map-type.service';
import { NzTableData } from '../utilities/nz-table.adapter';
import { Subscription } from 'rxjs';
import { Assert } from '../utilities/assert';
import { AddressTokenizer } from '../utilities/address.helper';

@Component({
    templateUrl: './map-form.component.html',
})
export class MapFormComponent implements OnInit {
    @ViewChild('tplMapTypeForm') tplMapTypeForm!: TemplateRef<object>;
    @ViewChild('mapTypeForm', { static: false }) mapTypeForm!: NgForm;
    @ViewChild('tplFullAddress') tplFullAddress!: TemplateRef<object>;
    @ViewChild('addressInput', { static: false }) addressInput!: NgModel;

    mapForm!: FormGroup;
    mapUploadUrl = urls.MapUrls.uploadMap;
    mapTypes: MapType[] = [];
    mapType: MapType = new MapType();
    states: State[] = [];
    isEvacuationMap = false;
    fullAddress = '';
    fullAddressError: string | null = null;

    readonly nzModalData: MapModalData = inject(NZ_MODAL_DATA);
    private modalRefMT: NzModalRef | null = null;
    private modalRefMTS: Subscription | null = null;
    private mapTypeFormS: Subscription | null | undefined = null;

    constructor(
        private fb: FormBuilder,
        private service: MapService,
        private mapTypeService: MapTypeService,
        private stateService: StateService,
        private message: NzNotificationService,
        private modalService: NzModalService,
        private modalRef: NzModalRef
    ) {
        this.mapForm = this.fb.group({
            id: [null],
            accountId: [this.nzModalData.accountId],
            name: ['', Validators.required],
            mapTypeId: [null, Validators.required],
            file: [null],
            isEvacuationMap: [false],
            description: [''],
            addressLine1: [''],
            addressLine2: [''],
            city: [''],
            state: [''],
            zip: [''],
        });
    }

    ngOnInit(): void {
        // Determine if this is evacuation map mode
        this.isEvacuationMap = this.nzModalData.isEvacuationMap || this.nzModalData.map?.isEvacuationMap || false;
        this.mapForm.controls['file'].setValidators(this.isEvacuationMap ? [] : [Validators.required]);

        this.mapTypeService.getAllAtOnce().subscribe((nzMapTypes: NzTableData<MapType>) => {
            // Filter map types based on evacuation map mode
            this.mapTypes = nzMapTypes.data.filter(mt => mt.isEvacuationMapType === this.isEvacuationMap);

            this.mapForm.controls['mapTypeId'].patchValue(
                this.nzModalData.map?.mapTypeId || (this.mapTypes.length > 0 ? this.mapTypes[0].id : null)
            );
            if (this.nzModalData.map) {
                this.mapForm.patchValue(this.nzModalData.map);
            }

            // Set isEvacuationMap in form
            this.mapForm.patchValue({ isEvacuationMap: this.isEvacuationMap });
        });

        // Load states if this is an evacuation map
        if (this.isEvacuationMap) {
            this.stateService.getAll().subscribe((states: State[]) => {
                this.states = states;
            });
        }
    }

    onMapTypeChanged(mapTypeId: number): void {
        if (mapTypeId == -1) {
            this.mapType = new MapType();
            this.mapType.isEvacuationMapType = this.isEvacuationMap; // Set the correct type
            if (this.modalRefMTS) {
                this.modalRefMTS.unsubscribe();
            }
            this.modalRefMT = this.modalService.create({
                nzTitle: this.isEvacuationMap ? 'Evacuation Map Type' : 'Map Type',
                nzContent: this.tplMapTypeForm,
                nzOkText: 'Add',
                nzOkDisabled: true,
                nzOnOk: () => {
                    return this.mapTypeService.create(this.mapType).subscribe((savedMapType: MapType) => {
                        this.mapTypes.push(savedMapType);
                        this.mapTypes.sort((a, b) => a.sortOrder - b.sortOrder);
                        this.mapForm.controls['mapTypeId'].patchValue(savedMapType.id);
                        return true;
                    });
                },
            });
            this.modalRefMTS = this.modalRefMT.afterOpen.subscribe(() => {
                if (this.mapTypeFormS) {
                    this.mapTypeFormS.unsubscribe();
                }
                this.mapTypeFormS = this.mapTypeForm.valueChanges?.subscribe(() => {
                    if (this.modalRefMT) {
                        this.modalRefMT?.updateConfig({
                            nzOkDisabled: this.mapTypeForm.valid !== true,
                        });
                    }
                });
            });
        }
    }

    deleteMap = (mapPath: string): void => {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the map?',
            nzOnOk: () => {
                this.service.deleteMapFile({ path: mapPath }).subscribe(() => {
                    this.mapForm.controls['file'].patchValue(null);
                });
            },
        });
    };

    onDownloadFile = (mapPath: string): void => {
        this.service.getMapFile({ path: mapPath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, FileHelper.getFilenameFromUrl(mapPath) || 'map');
        });
    };

    onFullAddressClicked(): void {
        this.fullAddress = '';
        this.fullAddressError = null;
        const modalRef: NzModalRef = this.modalService.create({
            nzTitle: 'Address Line Splitter',
            nzContent: this.tplFullAddress,
            nzFooter: [
                { label: 'Cancel', onClick: () => modalRef.destroy() },
                {
                    label: 'Tokenize',
                    type: 'primary',
                    disabled: () => Assert.isEmptyString(this.fullAddress),
                    onClick: () => {
                        try {
                            this.addressInput.control.setErrors(null);
                            const formattedAddress = AddressTokenizer.tokenize(this.fullAddress);
                            this.mapForm.patchValue(formattedAddress);
                            modalRef.destroy();
                        } catch (error) {
                            if (error instanceof Error) {
                                this.fullAddressError = AddressTokenizer.formatError(error.message);
                            } else {
                                this.fullAddressError = AddressTokenizer.formatError('An unknown error occurred');
                            }
                            this.addressInput.control.setErrors({ addressFormat: this.fullAddressError });
                        }
                    },
                },
            ],
        });
    }

    save(): void {
        CommonFunctions.markFormGroupAsDirty(this.mapForm);
        if (!this.mapForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }

        const map = this.mapForm.value;
        map.mapType = this.mapTypes.find(mt => mt.id === map.mapTypeId);
        const observable = this.nzModalData.map ? this.service.update(this.nzModalData.map.id, map) : this.service.create(map);

        observable.subscribe({
            next: (minute: Map) => {
                this.message.success(Messages.mapSaveSuccess, '', {
                    nzKey: 'key',
                });

                this.modalRef.close(minute);
            },
            error: error => CommonFunctions.setFormError(error, this.mapForm),
        });
    }

    cancel(): void {
        this.modalRef.close(null);
    }
}
