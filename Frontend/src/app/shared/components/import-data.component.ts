import { Component, ContentChild, EventEmitter, Input, OnDestroy, Output, TemplateRef } from '@angular/core';
import { NzUploadFile } from 'ng-zorro-antd/upload';
import * as ExcelJS from 'exceljs';
import { Observable, Subscription } from 'rxjs';
import { ImportFilter, ImportableData, ValidationFilter } from 'src/app/models/types/import.type';

@Component({
    selector: 'app-import-data',
    templateUrl: './import-data.component.html',
})
export class ImportDataComponent<T extends ImportableData> implements OnDestroy {
    @ContentChild('description') descriptionTemplate!: TemplateRef<any>;
    @ContentChild('columns') columnsTemplate!: TemplateRef<any>;
    @ContentChild('rowColumns') rowColumnsTemplate!: TemplateRef<any>;

    @Input() title = 'Import Data';
    @Input() parseWorksheet!: (worksheet: ExcelJS.Worksheet) => T[];
    @Input() validateData!: (data: T[]) => Observable<T[]>;
    @Input() importData!: (data: T[]) => Observable<T[]>;
    @Input() showReturn = true;

    @Output() completed = new EventEmitter<void>();

    currentStep = 0;
    validatedData: T[] = [];
    importedData: T[] = [];
    validationFilter: ValidationFilter = 'Invalid';
    importFilter: ImportFilter = 'Rejected';
    private subscriptions: Subscription[] = [];

    get allValidateChecked(): boolean {
        return (
            this.getValidatedFilteredData().length > 0 &&
            this.getValidatedFilteredData().filter(vd => vd.selectStatus === 'unselected').length <= 0
        );
    }

    get isAllValidateDisabled(): boolean {
        return (
            this.getValidatedFilteredData().length <= 0 ||
            this.getValidatedFilteredData().filter(vd => vd.validationStatus === 'Invalid').length > 0
        );
    }

    get hasAnyItemChecked(): boolean {
        return this.getValidatedFilteredData().filter(vd => vd.selectStatus === 'selected').length > 0;
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    beforeUpload = (file: NzUploadFile): boolean => {
        const fileReader = new FileReader();
        fileReader.readAsArrayBuffer(file as unknown as Blob);

        fileReader.onloadend = async () => {
            // read data from xlsx file
            const workbook = new ExcelJS.Workbook();
            if (fileReader.result instanceof ArrayBuffer) {
                await workbook.xlsx.load(fileReader.result);
            } else {
                const errorMsg = `Unable to read file`;
                console.log(errorMsg);
                return;
            }

            const worksheet = workbook.getWorksheet(1) || workbook.addWorksheet();
            const parsedData = this.parseWorksheet(worksheet);
            const validateS = this.validateData(parsedData).subscribe({
                next: (validatedData: T[]) => {
                    this.validatedData = validatedData;
                    this.validationFilter = this.validatedData.every(d => d.validationStatus === 'Valid') ? 'Valid' : 'Invalid';
                    this.next();
                },
                error: error => console.log(error),
            });
            this.subscriptions.push(validateS);
        };

        return false;
    };

    getValidatedFilteredData(): T[] {
        return this.validationFilter === 'All'
            ? this.validatedData
            : this.validatedData.filter(vd => vd.validationStatus === this.validationFilter);
    }

    onValidateAllChecked(checked: boolean): void {
        this.getValidatedFilteredData().forEach(vd => (vd.selectStatus = checked ? 'selected' : 'unselected'));
    }

    onValidateItemChecked(d: T, checked: boolean): void {
        d.selectStatus = checked ? 'selected' : 'unselected';
    }

    getImportedFilteredData(): T[] {
        return this.importFilter === 'All' ? this.importedData : this.importedData.filter(id => id.importStatus === this.importFilter);
    }

    prev(): void {
        if (this.currentStep <= 0) {
            return;
        }
        this.currentStep--;
    }

    next(): void {
        if (this.currentStep > 1) {
            return;
        }
        if (this.currentStep === 0) {
            this.currentStep++;
            return;
        }

        // if ready for importing
        const importS = this.importData(this.validatedData.filter(vd => vd.selectStatus === 'selected')).subscribe((importedData: T[]) => {
            this.importedData = importedData;
            this.importFilter = this.importedData.every(id => id.importStatus === 'Imported') ? 'Imported' : 'Rejected';
            this.currentStep++;
        });
        this.subscriptions.push(importS);
    }

    returnClicked(): void {
        this.completed.emit();
    }
}
