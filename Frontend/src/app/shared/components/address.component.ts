import { Component, Input, OnDestroy, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { ControlValueAccessor, FormControl, FormGroup, NG_VALIDATORS, NG_VALUE_ACCESSOR, NgModel, Validator } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AccountAddress } from 'src/app/models/account-address';
import { State } from 'src/app/models/state';
import { Assert } from 'src/app/utilities/assert';
import * as urls from '../../utilities/urls';
import { NzModalRef, NzModalService } from 'ng-zorro-antd/modal';
import { AccountService } from 'src/app/account/account.service';
import { AddressTokenizer } from 'src/app/utilities/address.helper';

@Component({
    selector: 'app-address',
    templateUrl: './address.component.html',
    providers: [
        {
            provide: NG_VALUE_ACCESSOR,
            useExisting: AddressComponent,
            multi: true,
        },
        {
            provide: NG_VALIDATORS,
            useExisting: AddressComponent,
            multi: true,
        },
    ],
})
export class AddressComponent implements OnInit, OnDestroy, ControlValueAccessor, Validator {
    @ViewChild('tplFullAddress') tplFullAddress!: TemplateRef<object>;
    @ViewChild('addressInput', { static: false }) addressInput!: NgModel;

    form!: FormGroup;
    @Input() states: State[] = [];
    photoUploadUrl = urls.AccountUrls.uploadAddressPhoto;
    fullAddress = '';
    fullAddressError: string | null = null;

    private subscriptions: Subscription[] = [];

    // eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
    onChange = (value: AccountAddress) => {};

    // eslint-disable-next-line @typescript-eslint/no-empty-function
    onTouched = () => {};

    constructor(
        private accountService: AccountService,
        private modalService: NzModalService
    ) {}

    ngOnInit(): void {
        this.form = new FormGroup({
            id: new FormControl(null),
            accountId: new FormControl(null),
            addressLine1: new FormControl(''),
            addressLine2: new FormControl(''),
            city: new FormControl(''),
            state: new FormControl(''),
            zip: new FormControl(''),
            telephones: new FormControl([]),
            web: new FormControl(''),
            photos: new FormControl([]),
        });
        const formGroupS = this.form.valueChanges.subscribe(value => {
            this.onChange(value);
        });
        this.subscriptions.push(formGroupS);
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    writeValue(value: AccountAddress) {
        if (Assert.isNotNull(value)) {
            this.patchForm(value);
        }
    }

    registerOnChange(fn: (value: AccountAddress) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    validate({ value }: FormControl) {
        return !this.form || this.form.valid ? null : { invalidAddress: 'Address is invalid', value };
    }

    deletePhoto = (photoPath: string): void => {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the photo?',
            nzOnOk: () => {
                this.accountService.deleteAddressPhoto({ path: photoPath }).subscribe(() => {
                    const photos = this.form.controls['photos'].value || [];
                    const index = photos.indexOf(photoPath);
                    if (index > -1) {
                        photos.splice(index, 1);
                    }
                    this.form.controls['photos'].patchValue(photos);
                });
            },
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
                            this.form.patchValue(formattedAddress);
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

    private patchForm(value: AccountAddress = new AccountAddress()): void {
        this.form.patchValue(value);
    }
}
