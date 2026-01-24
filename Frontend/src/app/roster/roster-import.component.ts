import { Component, OnInit } from '@angular/core';
import { NzUploadFile } from 'ng-zorro-antd/upload';
import * as ExcelJS from 'exceljs';
import { Account } from '../models/account';
import { User } from '../models/user';
import { ValidationFilter, ImportFilter } from '../models/types/import.type';
import { RosterService } from './roster.service';
import { AccountUser } from '../models/account-user';
import { Role } from '../models/role';
import { ActivatedRoute, Router } from '@angular/router';
import { NumberHelper } from '../utilities/number.helper';
import { RoleService } from '../shared/services/role.service';
import { AccountService } from '../account/account.service';
import { mergeMap } from 'rxjs';
import { getAdminRoleIdByAccountTypeId, getRoleIdsByAccountTypeId } from '../models/helpers/role.helper';
import { StaffTypeService } from '../shared/services/staff-type.service';
import { StaffPosition, StaffPositionSearch } from '../models/staff-position';
import { StaffType } from '../models/staff-type';
import { StaffPositionService } from './staff-position.service';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { StringHelper } from '../utilities/string.helper';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { Assert } from '../utilities/assert';
import { RecommendedAction } from '../models/types/recommended-action.type';

@Component({
    templateUrl: './roster-import.component.html',
})
export class RosterImportComponent implements OnInit {
    currentStep = 0;
    validatedAccountUsers: AccountUser[] = [];
    importedAccountUsers: AccountUser[] = [];
    validationFilter: ValidationFilter = 'Invalid';
    importFilter: ImportFilter = 'Rejected';
    private accountId: number;
    private account!: Account;
    private roles: Role[] = [];
    private teamRoleIds: number[] = [];
    private adminRoleId = 1;
    private adminRole: Role | null = null;
    private staffTypes: StaffType[] = [];
    private staffPositions: StaffPosition[] = [];

    get allValidateChecked(): boolean {
        return (
            this.getValidatedFilteredData().length > 0 &&
            this.getValidatedFilteredData().filter(va => va.user.selectStatus === 'unselected').length <= 0
        );
    }

    get isAllValidateDisabled(): boolean {
        return (
            this.getValidatedFilteredData().length <= 0 ||
            this.getValidatedFilteredData().filter(va => va.user.validationStatus === 'Invalid').length > 0
        );
    }

    get hasAnyItemChecked(): boolean {
        return this.getValidatedFilteredData().filter(va => va.user.selectStatus === 'selected').length > 0;
    }

    constructor(
        private activatedRoute: ActivatedRoute,
        private router: Router,
        private service: RosterService,
        private accountService: AccountService,
        private roleService: RoleService,
        private staffTypeService: StaffTypeService,
        private staffPositionService: StaffPositionService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
    }

    ngOnInit(): void {
        this.accountService
            .get(this.accountId)
            .pipe(
                mergeMap((account: Account) => {
                    this.account = account;
                    this.teamRoleIds = getRoleIdsByAccountTypeId(account.accountTypeId);
                    this.adminRoleId = getAdminRoleIdByAccountTypeId(account.accountTypeId);
                    return this.staffTypeService.getAllAtOnce();
                }),
                mergeMap((staffTypes: NzTableData<StaffType>) => {
                    this.staffTypes = staffTypes.data;
                    const tableSearchSP = new NzTableSearch<StaffPositionSearch>(new StaffPositionSearch(), 'sortOrder');
                    tableSearchSP.search.accountId = this.accountId;
                    return this.staffPositionService.getAllAtOnce(tableSearchSP);
                }),
                mergeMap((staffPositions: NzTableData<StaffPosition>) => {
                    this.staffPositions = staffPositions.data;
                    return this.roleService.getAll();
                })
            )
            .subscribe((roles: Role[]) => {
                this.roles = roles.filter(r => this.teamRoleIds.includes(r.id));
                this.adminRole = roles.find(r => r.id === this.adminRoleId) || null;
            });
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
            const accountUsers: AccountUser[] = [];
            let readingData = false;
            worksheet.eachRow({ includeEmpty: false }, row => {
                if (!readingData && (row.getCell(1).value?.toString() || '').startsWith('School:')) {
                    const schoolName = (row.getCell(1).value || '').toString().replace('School: ', '').trim();
                    console.log(schoolName);
                } else if (!readingData && row.getCell(1).value === 'First Name') {
                    readingData = true;
                } else if (readingData) {
                    const data: string[] = [];
                    row.eachCell({ includeEmpty: true }, cell => {
                        if (cell.type === ExcelJS.ValueType.Hyperlink) {
                            data.push((cell.hyperlink || '').trim().replace('mailto:', ''));
                        } else {
                            data.push((cell.text || '').trim());
                        }
                    });
                    const accountUser = new AccountUser();
                    accountUser.account = new Account();
                    accountUser.user = new User();

                    accountUser.account.id = this.accountId;
                    accountUser.user.name = `${data[0]} ${data[1]}`.trim();
                    accountUser.user.userName = data[5] || '';
                    accountUser.user.emails = Assert.isNotEmptyString(data[5]) ? [data[5]] : [];
                    accountUser.user.telephones = [
                        StringHelper.formatTelephoneNumberAndExtension({ telephoneNumber: data[6] || '', extension: data[7] || '' }),
                    ];
                    accountUser.user.certifications = [];
                    accountUser.customData.idNumber = data[8] || '';
                    accountUser.customData.radio = data[9] || '';
                    accountUser.customData.roomNumber = data[10] || '';
                    accountUser.customData.hireDate = DateTimeHelper.formatDate(new Date(data[11]), 'P');
                    accountUser.customData.departureDate = DateTimeHelper.formatDate(new Date(data[12]), 'P');
                    accountUser.role = this.roles[this.roles.length - 1];
                    accountUser.specificRole = data[4] || '';

                    const staffType = this.staffTypes.find(st => st.name === data[2]);
                    if (staffType) {
                        accountUser.staffType = staffType;
                        accountUser.staffTypeId = staffType.id;
                    }

                    const staffPosition = this.staffPositions.find(sp => sp.name === data[3] || sp.originalName === data[3]);
                    if (staffPosition) {
                        accountUser.staffPositionId = staffPosition.id;
                        accountUser.staffPosition = staffPosition;
                        accountUser.staffPositionAccountId = staffPosition.idByAccountId;
                        if (staffPosition.idByAccountId) {
                            accountUser.staffPositionAccount = new StaffPosition({
                                id: staffPosition.idByAccountId,
                                name: staffPosition.name,
                            });
                        }
                        if (staffPosition.name === 'Principal' || staffPosition.originalName === 'Principal') {
                            accountUser.role = this.adminRole || this.roles[this.roles.length - 1];
                        }
                    }

                    accountUsers.push(accountUser);
                }
            });
            this.service.validate(accountUsers).subscribe((validatedAccountUsers: AccountUser[]) => {
                this.validatedAccountUsers = validatedAccountUsers;
                this.validationFilter = this.validatedAccountUsers.every(au => au.user.validationStatus === 'Valid') ? 'Valid' : 'Invalid';
                validatedAccountUsers
                    .filter(au => au.user.validationStatus === 'Valid')
                    .forEach(au => {
                        au.user.selectedAction = au.user.recommendedAction === 'Review' ? 'None' : au.user.recommendedAction;
                    });
                this.next();
            });
        };

        return false;
    };

    getValidatedFilteredData(): AccountUser[] {
        return this.validationFilter === 'All'
            ? this.validatedAccountUsers
            : this.validatedAccountUsers.filter(va => va.user.validationStatus === this.validationFilter);
    }

    onValidateAllChecked(checked: boolean): void {
        this.getValidatedFilteredData().forEach(va => (va.user.selectStatus = checked ? 'selected' : 'unselected'));
    }

    onValidateItemChecked(au: AccountUser, checked: boolean): void {
        au.user.selectStatus = checked ? 'selected' : 'unselected';
    }

    getImportedFilteredData(): AccountUser[] {
        return this.importFilter === 'All'
            ? this.importedAccountUsers
            : this.importedAccountUsers.filter(ia => ia.user.importStatus === this.importFilter);
    }

    prev(): void {
        if (this.currentStep <= 0) {
            return;
        }
        this.currentStep--;
    }

    updatedSelectedAction(user: User, action: RecommendedAction): void {
        user.selectedAction = action;
        user.selectStatus = 'unselected';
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
        this.service
            .import(this.validatedAccountUsers.filter(a => a.user.selectStatus === 'selected'))
            .subscribe((importedAccountUsers: AccountUser[]) => {
                this.importedAccountUsers = importedAccountUsers;
                this.importFilter = this.importedAccountUsers.every(au => au.user.importStatus === 'Imported') ? 'Imported' : 'Rejected';
                this.currentStep++;
            });
    }

    closeClicked(): void {
        this.router.navigate(['../'], { relativeTo: this.activatedRoute });
    }
}
