import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormArray, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NzNotificationService } from 'ng-zorro-antd/notification';
import { Subscription, mergeMap, of } from 'rxjs';
import { Role } from '../models/role';
import { State } from '../models/state';
import { Assert } from '../utilities/assert';
import { CommonFunctions } from '../utilities/common-functions';
import { Messages } from '../utilities/message';
import { CustomValidators } from '../utilities/validators';
import { RoleService } from '../shared/services/role.service';
import { RosterService } from './roster.service';
import { NumberHelper } from '../utilities/number.helper';
import { AccountService } from '../account/account.service';
import { Account } from '../models/account';
import { Roles, getRoleIdsByAccountTypeId } from '../models/helpers/role.helper';
import { StaffTypeService } from '../shared/services/staff-type.service';
import { StaffPosition, StaffPositionSearch } from '../models/staff-position';
import { StaffType } from '../models/staff-type';
import { StaffPositionService } from './staff-position.service';
import { NzTableData, NzTableSearch } from '../utilities/nz-table.adapter';
import { User, UserSearch } from '../models/user';
import { UserService } from '../account-user/user.service';
import { NzModalService } from 'ng-zorro-antd/modal';
import { StaffTypeComponent } from '../shared/components/staff-type.component';
import { StaffPositionComponent } from '../shared/components/staff-position.component';
import { Certification } from '../models/types/certification.type';
import { IFilePathDto } from '../models/file';
import { SaveAsHelper } from '../utilities/save-as.helper';
import { DateTimeHelper } from '../utilities/date-time.helper';
import * as urls from '../utilities/urls';
import { plainToClass } from 'class-transformer';
import { UserPhoto } from '../models/user-photo';
import { UserPhotoService } from './user-photo.service';
import { RecommendedAction } from '../models/types/recommended-action.type';
import { AccountUser } from '../models/account-user';
import { AuthService } from '../auth/auth.service';
import { AccountTypeId } from '../models/helpers/account-type.helper';

@Component({
    templateUrl: './roster-add.component.html',
})
export class RosterAddComponent implements OnInit, OnDestroy {
    states: State[] = [];
    roles: Role[] = [];
    teamRoleIds: number[] = [];
    passwordVisible = false;
    accountUserForm!: FormGroup;
    userForm!: FormGroup;
    staffTypes: StaffType[] = [];
    staffPositions: StaffPosition[] = [];
    staffPositionsICG: StaffPosition[] = [];
    selectedStaffPosition: StaffPosition | null = null;
    tableSearchU!: NzTableSearch<UserSearch>;
    tableDataU: NzTableData<User> = new NzTableData<User>();
    selectedUser: User | null = null;
    accountId: number;
    avatarUploadUrl = urls.UserPhotosUrls.upload;
    accountUserPhotos: UserPhoto[] = [];
    private subscriptions: Array<Subscription> = [];
    private account!: Account;
    private shouldContinueToEdit = false;

    spCompareWith = (o1: StaffPosition, o2: StaffPosition) => this.compareStaffPositions(o1, o2);

    get telephones(): FormArray {
        return this.userForm.controls['telephones'] as FormArray;
    }

    constructor(
        private fb: FormBuilder,
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private roleService: RoleService,
        private accountService: AccountService,
        private service: RosterService,
        private staffTypeService: StaffTypeService,
        private staffPositionService: StaffPositionService,
        private userService: UserService,
        private userPhotoService: UserPhotoService,
        private message: NzNotificationService,
        private modalService: NzModalService,
        private authService: AuthService
    ) {
        this.accountId = NumberHelper.toNumber(this.activatedRoute.snapshot.parent?.parent?.params['schoolId']) || 0;
        this.avatarUploadUrl = `${urls.UserPhotosUrls.upload}/${this.accountId}`;
        this.accountUserForm = this.fb.group({
            accountId: [this.accountId],
            roleId: [null, [Validators.required]],
            user: this.fb.group({
                id: [null],
                userName: ['', [CustomValidators.emailValidator]],
                password: ['', [CustomValidators.passwordValidator]],
                confirmPassword: ['', [CustomValidators.compareValidator('password')]],
                emails: [[]],
                name: ['', [Validators.required]],
                telephones: [[]],
                photos: [[]],
                certifications: [[]],
                roleId: [null, [Validators.required]],
                selectedAction: ['None' as RecommendedAction],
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
        const userNameS = this.userForm.controls['userName'].valueChanges.subscribe(value => {
            this.userForm.controls['emails'].patchValue(Assert.isEmptyString(value) ? [] : [value]);
        });
        const roleS = this.userForm.controls['roleId'].valueChanges.subscribe(value => {
            this.accountUserForm.controls['roleId'].patchValue(value);
        });
        this.subscriptions.push(userNameS, roleS);
    }

    ngOnInit(): void {
        this.tableSearchU = new NzTableSearch<UserSearch>(new UserSearch(), 'name');
        this.refreshUserSearch();
        this.accountService
            .get(this.accountId)
            .pipe(
                mergeMap((account: Account) => {
                    this.account = account;
                    this.teamRoleIds = getRoleIdsByAccountTypeId(account.accountTypeId);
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
                    return this.roleService.getAll();
                })
            )
            .subscribe((roles: Role[]) => {
                this.roles = roles.filter(r => this.teamRoleIds.includes(r.id));
                this.userForm.controls['roleId'].patchValue(Roles.Staff);
            });
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach(s => s.unsubscribe());
    }

    refreshUserSearch(startFromPageOne = true): void {
        if (startFromPageOne) {
            this.tableSearchU.pageIndex = 1;
        }
        // Set clientId if not ICGroup account type
        const clientId = this.authService.getAccountTypeId() !== AccountTypeId.ICGroup ? this.authService.getParentAccountId() : undefined;
        this.userService.searchUser(this.tableSearchU, clientId).subscribe((data: NzTableData<User>) => {
            this.tableDataU = data;
        });
    }

    onUserSelected(user: User | null): void {
        if (user) {
            this.userForm.controls['password'].setValidators([CustomValidators.passwordValidator]);
            this.userForm.patchValue(user);
        } else {
            this.userForm.controls['password'].setValidators([CustomValidators.passwordValidator]);
            this.userForm.reset({
                id: null,
                userName: '',
                password: '',
                confirmPassword: '',
                emails: [],
                name: '',
                telephones: [],
                photos: [],
                certifications: [],
                roleId: null,
                selectedAction: 'None' as RecommendedAction,
            });
            this.userForm.controls['roleId'].patchValue(Roles.Staff);
        }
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
        this.accountUserPhotos.push(...uploadedPhotos);
        this.userForm.controls['photos'].patchValue([]);
    };

    deleteAvatar = (photo: UserPhoto, index: number): void => {
        this.modalService.confirm({
            nzTitle: 'Are you sure you want to delete the avatar?',
            nzOnOk: () => {
                this.userPhotoService.delete(photo.id).subscribe(() => {
                    this.accountUserPhotos.splice(index, 1);
                });
            },
        });
    };

    submitForm(): void {
        this.shouldContinueToEdit = false;
        this.processForm();
    }

    submitFormAndContinue(): void {
        this.shouldContinueToEdit = true;
        this.processForm();
    }

    private processForm(): void {
        CommonFunctions.markFormGroupAsDirty(this.accountUserForm);
        if (!this.accountUserForm.valid) {
            this.message.error(Messages.error, '', {
                nzKey: 'key',
            });
            return;
        }
        const userToCreate = this.accountUserForm.value;
        userToCreate.account = { id: this.accountId };
        userToCreate.customData.hireDate = DateTimeHelper.formatDate(userToCreate.customData.hireDate, 'P');
        userToCreate.customData.departureDate = DateTimeHelper.formatDate(userToCreate.customData.departureDate, 'P');
        delete userToCreate.user.roleId;

        // If user.id is set, directly create without validation
        if (userToCreate.user.id) {
            this.service.create(userToCreate).subscribe({
                next: result => {
                    const userId = result.user?.id || null;
                    this.message.success(Messages.rosterCreateSuccess, '', {
                        nzKey: 'key',
                    });
                    this.navigateAfterSave(userId);
                },
                error: error => {
                    CommonFunctions.setFormError(error, this.accountUserForm);
                },
            });
            return;
        }

        this.service.validate([userToCreate]).subscribe((validatedAccountUsers: AccountUser[]) => {
            const accountUserValidated = Assert.isNotEmptyArray(validatedAccountUsers) ? validatedAccountUsers[0] : null;

            if (accountUserValidated) {
                const recommendedAction = accountUserValidated.user?.recommendedAction;

                if (recommendedAction === 'Insert') {
                    // Directly import without showing validation modal
                    this.save([accountUserValidated]);
                } else if (['Update', 'Review'].includes(recommendedAction as string)) {
                    // Show validation messages in a modal
                    this.showValidationModal(accountUserValidated);
                }
            }
        });
    }

    private showValidationModal(accountUser: AccountUser): void {
        const modal = this.modalService.create({
            nzTitle: 'Validation Results',
            nzContent: `
                <div>
                    <p>Name: ${accountUser.user?.name}</p>
                    <p>Email: ${accountUser.user?.userName}</p>
                    <p>Recommended Action: ${accountUser.user?.recommendedAction}</p>
                    <p>Validation Messages:</p>
                    <ul>
                        ${(accountUser.user?.validationMessages || []).map(msg => `<li>${msg}</li>`).join('')}
                    </ul>
                </div>
            `,
            nzFooter: [
                {
                    label: 'Cancel',
                    onClick: () => {
                        modal.destroy();
                    },
                },
                {
                    label: 'Insert',
                    type: accountUser.user?.recommendedAction === 'Insert' ? 'primary' : 'default',
                    onClick: () => {
                        accountUser.user.selectedAction = 'Insert';
                        this.save([accountUser]);
                        modal.destroy();
                    },
                },
                {
                    label: 'Update',
                    type: accountUser.user?.recommendedAction !== 'Insert' ? 'primary' : 'default',
                    onClick: () => {
                        accountUser.user.selectedAction = 'Update';
                        this.save([accountUser]);
                        modal.destroy();
                    },
                },
            ],
        });
    }

    private save(accountUsers: AccountUser[]): void {
        this.service.import(accountUsers).subscribe({
            next: result => {
                // Check if import was rejected
                if (result?.length > 0 && result[0].user?.importStatus === 'Rejected') {
                    const validationMessages = result[0].user?.validationMessages || [];
                    const errorMessage = validationMessages.join('\n') || 'Import failed';
                    this.message.error(errorMessage, '', {
                        nzKey: 'key',
                        nzDuration: 5000,
                    });
                    return;
                }

                const userId = result?.length > 0 ? result[0].user?.id : null;

                if (this.accountUserPhotos && this.accountUserPhotos.filter(up => Assert.isNull(up.userId)).length > 0) {
                    // Get the user ID from the import result

                    if (userId) {
                        // Process photos one by one using observables
                        let completeCount = 0;
                        const photosToUpdate = this.accountUserPhotos.filter(up => Assert.isNull(up.userId));
                        const totalPhotos = photosToUpdate.length;
                        let hasError = false;

                        // For each photo
                        photosToUpdate.forEach(photo => {
                            photo.userId = userId;
                            photo.user = plainToClass(User, { id: userId });

                            this.userPhotoService.update(photo.id, photo).subscribe({
                                next: () => {
                                    completeCount++;
                                    if (completeCount === totalPhotos) {
                                        // All photos processed
                                        if (hasError) {
                                            this.message.warning('Staff created but there was an issue with some photos', '', {
                                                nzKey: 'photo-warning',
                                            });
                                        }
                                        this.showSuccessAndNavigate(userId);
                                    }
                                },
                                error: () => {
                                    hasError = true;
                                    completeCount++;
                                    if (completeCount === totalPhotos) {
                                        // All photos attempted
                                        this.message.warning('Staff created but there was an issue with photos', '', {
                                            nzKey: 'photo-warning',
                                        });
                                        this.navigateAfterSave(userId);
                                    }
                                },
                            });
                        });
                    } else {
                        // No user ID returned, just show success and navigate
                        this.showSuccessAndNavigate(userId);
                    }
                } else {
                    // No photos to update, just show success and navigate
                    this.showSuccessAndNavigate(userId);
                }
            },
            error: error => CommonFunctions.setFormError(error, this.accountUserForm),
        });
    }

    private showSuccessAndNavigate(userId: number | null): void {
        this.message.success(Messages.rosterCreateSuccess, '', {
            nzKey: 'key',
        });
        this.navigateAfterSave(userId);
    }

    private navigateAfterSave(userId: number | null): void {
        if (this.shouldContinueToEdit && userId) {
            this.router.navigate(['../edit', userId], { relativeTo: this.activatedRoute });
        } else {
            this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
        }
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

    cancel(): void {
        this.router.navigate(['../list'], { relativeTo: this.activatedRoute });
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
