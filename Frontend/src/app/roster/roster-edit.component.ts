import { Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subscription, mergeMap, of } from 'rxjs';
import { Role } from '../models/role';
import { State } from '../models/state';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { CustomValidators } from '../utilities/validators';
import { RoleService } from '../shared/services/role.service';
import { NumberHelper } from '../utilities/number.helper';
import { AccountUser } from '../models/account-user';
import { EmailsComponent } from '../shared/components/emails.component';
import { RosterService } from './roster.service';
import { AccountService } from '../account/account.service';
import { Account } from '../models/account';
import { Roles, getRoleIdsByAccountTypeId } from '../models/helpers/role.helper';
import { StaffTypeService } from '../shared/services/staff-type.service';
import { StaffPositionService } from './staff-position.service';
import { StaffType } from '../models/staff-type';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { StaffPosition, StaffPositionSearch } from '../models/staff-position';
import { StaffTypeComponent } from '../shared/components/staff-type.component';
import { StaffPositionComponent } from '../shared/components/staff-position.component';
import { NzModalService } from 'ng-zorro-antd/modal';
import * as urls from '../utilities/urls';
import { Certification } from '../models/types/certification.type';
import { IFilePathDto } from '../models/file';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';
import { DateTimeHelper } from '../utilities/date-time.helper';
import { plainToClass } from 'class-transformer';
import { UserPhoto } from '../models/user-photo';
import { UserPhotoService } from './user-photo.service';
import { Assert } from '../utilities/assert';

@Component({
    templateUrl: './roster-edit.component.html',
})
export class RosterEditComponent implements OnInit, OnDestroy {
    @ViewChild('tplEmails') emailsComponent!: EmailsComponent;
    states: State[] = [];
    roles: Role[] = [];
    teamRoleIds: number[] = [];
    passwordVisible = false;
    accountUserForm!: FormGroup;
    userForm!: FormGroup;
    accountUser: AccountUser | null = null;
    staffTypes: StaffType[] = [];
    staffPositions: StaffPosition[] = [];
    staffPositionsICG: StaffPosition[] = [];
    selectedStaffPosition: StaffPosition | null = null;
    avatarUploadUrl = urls.UserPhotosUrls.uploadAvatar;
    accountId: number;
    userId = 0;
    private subscriptions: Array<Subscription> = [];

    spCompareWith: (o1: StaffPosition, o2: StaffPosition) => boolean = (o1, o2) => this.compareStaffPositions(o1, o2);

    get emails(): FormArray {
        return this.userForm.controls['emails'] as FormArray;
    }

    get telephones(): FormArray {
        return this.userForm.controls['telephones'] as FormArray;
    }

    get deleteText(): string {
        return this.authService.getAccountTypeId() === AccountTypeId.ICGroup ? 'delete' : 'deactivate';
    }

    get isAdmin(): boolean {
        return (
            this.authService.getAccountTypeId() === AccountTypeId.ICGroup ||
            this.authService.isImpersonating() ||
            this.authService.getRoleId() === Roles.Principal
        );
    }

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private authService: AuthService,
        private roleService: RoleService,
        private accountService: AccountService,
        private service: RosterService,
        private staffTypeService: StaffTypeService,
        private staffPositionService: StaffPositionService,
        private userPhotoService: UserPhotoService,
        private message: NzNotificationService,
        private modalService: NzModalService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.accountUserForm = this.fb.group({
            accountId: [null, [Validators.required]],
            userId: [null, [Validators.required]],
            roleId: [null, [Validators.required]],
            user: this.fb.group({
                id: [null, [Validators.required]],
                userName: ['', [CustomValidators.emailValidator]],
                password: [null, [CustomValidators.passwordValidator]],
                confirmPassword: [null, [CustomValidators.compareValidator('password')]],
                emails: [[]],
                name: ['', [Validators.required]],
                telephones: [[]],
                photos: [[]],
                certifications: [[]],
                roleId: [null, [Validators.required]],
            }),
            staffTypeId: [null],
            staffPositionId: [null],
            staffPositionAccountId: [null],
            specificRole: [''],
            customData: this.fb.group({
                title: [''],
                idNumber: [''],
                radio: [''],
                roomNumber: [''],
                hireDate: [''],
                departureDate: [''],
            }),
        });
        this.userForm = this.accountUserForm.controls['user'] as FormGroup;

        const roleS = this.userForm.controls['roleId'].valueChanges.subscribe(value => {
            this.accountUserForm.controls['roleId'].patchValue(value);
        });
        this.subscriptions.push(roleS);
    }

    ngOnInit(): void {
        this.accountService
            .get(this.accountId)
            .pipe(
                mergeMap((account: Account) => {
                    this.teamRoleIds = getRoleIdsByAccountTypeId(account.accountTypeId);
                    return this.roleService.getAll();
                }),
                mergeMap((roles: Role[]) => {
                    this.roles = roles.filter(r => this.teamRoleIds.includes(r.id));
                    return this.staffTypeService.getAllAtOnce();
                }),
                mergeMap((staffTypes: NzTableData<StaffType>) => {
                    this.staffTypes = staffTypes.data;
                    const tableSearchSP = new NzTableSearch<StaffPositionSearch>(new StaffPositionSearch(), 'sortOrder');
                    tableSearchSP.search.accountId = this.accountId;
                    return this.staffPositionService.getICGAllAtOnce(tableSearchSP);
                }),
                mergeMap((staffPositions: NzTableData<StaffPosition>) => {
                    this.staffPositionsICG = staffPositions.data;
                    const tableSearchSP = new NzTableSearch<StaffPositionSearch>(new StaffPositionSearch(), 'sortOrder');
                    tableSearchSP.search.accountId = this.accountId;
                    return this.staffPositionService.getAllAtOnce(tableSearchSP);
                }),
                mergeMap((staffPositionsCustom: NzTableData<StaffPosition>) => {
                    this.staffPositions = this.staffPositionService.mergeStaffPositions(this.staffPositionsICG, staffPositionsCustom.data);
                    return this.activatedRoute.paramMap;
                }),
                mergeMap((paramMap: ParamMap) => {
                    this.userId = NumberHelper.toNumber(paramMap.get('userId'));
                    return this.service.getById(this.accountId, this.userId);
                })
            )
            .subscribe((accountUser: AccountUser) => {
                this.accountUser = accountUser;
                this.accountUserForm.patchValue(accountUser);
                this.selectedStaffPosition =
                    this.staffPositions.find(sp =>
                        this.compareStaffPositions(sp, {
                            id: accountUser.staffPositionId,
                            idByAccountId: accountUser.staffPositionAccountId,
                        } as StaffPosition)
                    ) || null;
                if (this.selectedStaffPosition) {
                    this.onStaffPositionChange(this.selectedStaffPosition);
                }
                this.userForm.controls['roleId'].patchValue(accountUser.roleId);
                this.avatarUploadUrl = `${urls.UserPhotosUrls.uploadAvatar}/${this.accountId}/${this.userId}`;
            });
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    onStaffTypeChange(id: number): void {
        if (id === 0) {
            const rtModalRef = this.modalService.create<StaffTypeComponent, unknown, StaffType>({
                nzTitle: 'Add New Type',
                nzContent: StaffTypeComponent,
                nzFooter: null,
            });
            rtModalRef.afterClose.subscribe((staffType: StaffType | undefined) => {
                if (!staffType) {
                    this.accountUserForm.controls['staffTypeId'].setValue(null);
                    return;
                }
                this.staffTypes.push(staffType);
                this.staffTypes.sort((a, b) => a.name.localeCompare(b.name));
                this.accountUserForm.controls['staffTypeId'].setValue(staffType.id);
            });
        }
    }

    getStaffPositionsForICGId(staffPosition: StaffPosition): StaffPosition[] {
        return this.staffPositions.filter(sp => sp.id === staffPosition.id);
    }

    onStaffPositionChange(staffPosition: StaffPosition | undefined | null): void {
        if (staffPosition === null) {
            return;
        }
        if (staffPosition === undefined) {
            const rtModalRef = this.modalService.create<StaffPositionComponent, unknown, StaffPosition>({
                nzTitle: 'Add New Position',
                nzContent: StaffPositionComponent,
                nzFooter: null,
            });
            rtModalRef.afterClose.subscribe((staffPosition: StaffPosition | undefined) => {
                if (!staffPosition) {
                    this.accountUserForm.controls['staffPositionId'].setValue(null);
                    return;
                }
                this.staffPositions.push(staffPosition);
                this.staffPositions.sort((a, b) => a.name.localeCompare(b.name));
                this.accountUserForm.controls['staffPositionId'].setValue(staffPosition.id);
                this.accountUserForm.controls['staffPositionAccountId'].patchValue(null);
            });
        } else {
            const fSP = this.staffPositions.find(sp => this.compareStaffPositions(sp, staffPosition));
            this.accountUserForm.controls['staffPositionId'].patchValue(fSP?.id || null);
            this.accountUserForm.controls['staffPositionAccountId'].patchValue(fSP?.idByAccountId || null);
        }
    }

    fileUploaded = (files: unknown[]): void => {
        const uploadedPhotos = files.map((up: unknown) => plainToClass(UserPhoto, up));
        this.accountUser?.photos.push(...uploadedPhotos);
        this.userForm.controls['photos'].patchValue([]);
    };

    deleteAvatar = (photo: UserPhoto, index: number): void => {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the avatar?',
            nzOnOk: () => {
                this.userPhotoService.delete(photo.id).subscribe(() => {
                    this.accountUser?.photos.splice(index, 1);
                });
            },
        });
    };

    submitForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.accountUserForm);
        if (!this.accountUserForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        const userToUpdate = this.accountUserForm.value;
        userToUpdate.customData.hireDate = DateTimeHelper.formatDate(userToUpdate.customData.hireDate, 'P');
        userToUpdate.customData.departureDate = DateTimeHelper.formatDate(userToUpdate.customData.departureDate, 'P');
        delete userToUpdate.user.roleId;
        this.service.updateById(this.accountId, this.userId, userToUpdate).subscribe({
            next: () => {
                this.message.success(Messages.rosterUpdateSuccess, '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
            },
            error: error => CommonFunctions.setFormError(error, this.accountUserForm),
        });
    }

    cancel(): void {
        this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
    }

    deactivate(): void {
        this.service.deleteById(this.accountId, this.userId).subscribe({
            next: () => {
                this.message.success(Messages.rosterDeactivateSuccess(this.deleteText), '', {
                    nzKey: 'key',
                });

                this.router.navigate(['../../list'], { relativeTo: this.activatedRoute });
            },
        });
    }

    onDownloadCertification(c: Certification): void {
        this.service.getCertificationFile({ path: c.filePath }).subscribe((signedUrlPath: IFilePathDto) => {
            SaveAsHelper.triggerHiddenDownload(signedUrlPath.path, c.originalFileName);
        });
    }

    onDeleteCertification(c: Certification): void {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the certification?',
            nzOnOk: () => {
                (Assert.isEmptyString(c.filePath) ? of(true) : this.service.deleteCertificationFile({ path: c.filePath })).subscribe(() => {
                    const certifications = this.userForm.controls['certifications'].value || [];
                    const index = certifications.findIndex((_c: Certification) => _c.filePath === c.filePath);
                    if (index > -1) {
                        certifications.splice(index, 1);
                    }
                    this.userForm.controls['certifications'].patchValue(certifications);
                });
            },
        });
    }

    private compareStaffPositions(pos1: StaffPosition | null | undefined, pos2: StaffPosition | null | undefined): boolean {
        if (pos1 === null || pos1 === undefined || pos2 === null || pos2 === undefined) {
            return false;
        }

        // When idByAccountId is null for both, compare by id only (which is unique)
        if (pos1.idByAccountId === null && pos2.idByAccountId === null) {
            return pos1.id === pos2.id;
        }

        // When idByAccountId is present, compare both id and idByAccountId
        return pos1.id === pos2.id && pos1.idByAccountId === pos2.idByAccountId;
    }
}
