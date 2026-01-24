import { Component } from '@angular/core';
import { NzUploadFile } from 'ng-zorro-antd/upload';
import * as ExcelJS from 'exceljs';
import { AccountService } from './account.service';
import { Account } from '../models/account';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { AccountAddress } from '../models/account-address';
import { ValidationFilter, ImportFilter } from '../models/types/import.type';
import { ActivatedRoute, Router } from '@angular/router';
import { AccountStructure, convertFromAccountStructure, createClientAccountStructure } from '../models/helpers/account.helper';
import { Constant } from '../utilities/constants';
import { Assert } from '../utilities/assert';

@Component({
    templateUrl: './account-import.component.html',
})
export class AccountImportComponent {
    parentAccountId: number | null = null;
    currentStep = 0;
    validatedAccounts: Account[] = [];
    importedAccounts: Account[] = [];
    validationFilter: ValidationFilter = 'Invalid';
    importFilter: ImportFilter = 'Rejected';

    get allValidateChecked(): boolean {
        return (
            this.getValidatedFilteredData().length > 0 &&
            this.getValidatedFilteredData().filter(va => va.selectStatus === 'unselected').length <= 0
        );
    }

    get isAllValidateDisabled(): boolean {
        return (
            this.getValidatedFilteredData().length <= 0 ||
            this.getValidatedFilteredData().filter(va => va.validationStatus === 'Invalid').length > 0
        );
    }

    get hasAnyItemChecked(): boolean {
        return this.getValidatedFilteredData().filter(va => va.selectStatus === 'selected').length > 0;
    }

    constructor(
        private service: AccountService,
        private activatedRoute: ActivatedRoute,
        private router: Router
    ) {
        const account = this.activatedRoute.parent?.parent?.snapshot.data['client'] || new Account();
        this.parentAccountId = account.id || 0;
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
            const accountStructures: AccountStructure[] = [];
            let readingData = false;
            worksheet.eachRow({ includeEmpty: false }, row => {
                if (row.getCell(1).value === 'School/District Office') {
                    readingData = true;
                } else if (readingData) {
                    const schoolData: string[] = [];
                    row.eachCell(cell => {
                        if (cell.type === ExcelJS.ValueType.Hyperlink) {
                            schoolData.push((cell.hyperlink || '').trim());
                        } else {
                            schoolData.push((cell.text || '').trim());
                        }
                    });
                    const accountDto = createClientAccountStructure(new Account(), ['Principal']);

                    accountDto.account.accountTypeId =
                        (schoolData[1] || '').trim() === 'School' ? AccountTypeId.School : AccountTypeId.District;
                    accountDto.account.parentAccountId = this.parentAccountId;
                    accountDto.account.name = (schoolData[0] || '').trim();
                    if (accountDto.account.accountTypeId === AccountTypeId.School) {
                        const match = (schoolData[9] || '').match(Constant.schoolGrades);
                        accountDto.account.gradeFrom = (match ? match[1] : '').trim();
                        accountDto.account.gradeTo = (match ? match[2] : '').trim();
                        accountDto.account.enrollments = Number(schoolData[10]);
                    } else {
                        accountDto.account.gradeFrom = '';
                        accountDto.account.gradeTo = '';
                        accountDto.account.enrollments = 0;
                    }

                    const address = new AccountAddress();
                    address.addressLine1 = (schoolData[2] || '').trim();
                    address.city = (schoolData[3].split(',')[0] || '').trim();
                    address.state = (schoolData[3].split(',')[1] || '').trim();
                    address.telephones = [(schoolData[8] || '').trim()];
                    address.zip = (schoolData[4] || '').trim();
                    address.web = (schoolData[5] || '').trim();
                    accountDto.account.addresses = [address];

                    if (accountDto.Principal) {
                        accountDto.Principal.user.name = (schoolData[6] || '').trim();
                        accountDto.Principal.user.userName = (schoolData[7] || '').trim();
                        accountDto.Principal.user.emails = Assert.isNotEmptyString(accountDto.Principal.user.userName)
                            ? [accountDto.Principal.user.userName]
                            : [];
                        accountDto.Principal.user.telephones = [(schoolData[8] || '').trim()];
                        accountDto.Principal.user.certifications = [];
                    }
                    accountStructures.push(accountDto);
                }
            });

            this.service
                .validate(accountStructures.map(as => convertFromAccountStructure(as)))
                .subscribe((validatedAccounts: Account[]) => {
                    this.validatedAccounts = validatedAccounts;
                    this.validationFilter = this.validatedAccounts.every(a => a.validationStatus === 'Valid') ? 'Valid' : 'Invalid';
                    this.next();
                });
        };

        return false;
    };

    getValidatedFilteredData(): Account[] {
        return this.validationFilter === 'All'
            ? this.validatedAccounts
            : this.validatedAccounts.filter(va => va.validationStatus === this.validationFilter);
    }

    onValidateAllChecked(checked: boolean): void {
        this.getValidatedFilteredData().forEach(va => (va.selectStatus = checked ? 'selected' : 'unselected'));
    }

    onValidateItemChecked(va: Account, checked: boolean): void {
        va.selectStatus = checked ? 'selected' : 'unselected';
    }

    getImportedFilteredData(): Account[] {
        return this.importFilter === 'All'
            ? this.importedAccounts
            : this.importedAccounts.filter(ia => ia.importStatus === this.importFilter);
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
        this.service.import(this.validatedAccounts.filter(a => a.selectStatus === 'selected')).subscribe((importedAccounts: Account[]) => {
            this.importedAccounts = importedAccounts;
            this.importFilter = this.importedAccounts.every(a => a.importStatus === 'Imported') ? 'Imported' : 'Rejected';
            this.currentStep++;
        });
    }

    closeClicked(): void {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
    }
}
