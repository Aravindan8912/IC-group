import { v4 as uuidv4 } from 'uuid';
import { Account } from '../models/account';
import { AccountUser } from '../models/account-user';
import { TreeNode } from '../models/types/tree.type';
import { PathNode } from '../utilities/route.helper';
import { AccountStateModel } from './account.state';

export type AccountStatus = { status: boolean; label: string; route: string };

export const ImportHeadersKeyValueForAccounts: { [key: string]: string } = {
    'School/District Office': 'schoolName',
    Type: 'schoolType',
    Address: 'addressLine1',
    City: 'city',
    'Zip Code': 'zip',
    Link: 'link',
    Principal: 'principalName',
    'Principal email': 'principalEmail',
    'Principal Phone number': 'principalPhoneNumber',
    Grades: 'grades',
    Enrollment: 'enrollment',
};

export type AccountImport = {
    schoolName: string;
    schoolType: string;
    addressLine1: string;
    city: string;
    zip: string;
    link: string;
    principalName: string;
    principalEmail: string;
    principalPhoneNumber: string;
    grades: string;
    enrollment: string;
    itContactName: string;
    itContactEmail: string;
    itContactPhoneNumber: string;
};

export const getAccountTree = (accountUsers: AccountUser[]): TreeNode<Account>[] => {
    const accountTree = new Array<TreeNode<Account>>();
    accountUsers.forEach(au => {
        const pa = au.account.parentAccount || au.account;
        let paTN = accountTree.find(at => at.value.id === pa.id);
        if (!paTN) {
            paTN = new TreeNode<Account>(pa);
            accountTree.push(paTN);
        }
        if (au.account.parentAccount !== null) {
            paTN.addChild(new TreeNode<Account>(au.account));
        }
    });
    return accountTree;
};

export const getAccountStatusSections = (accountStateModel: AccountStateModel): AccountStatus[] => {
    const sections: AccountStatus[] = [];
    sections.push({ status: accountStateModel.onboardingStatus.schoolInfo, label: 'School General Info', route: 'edit' });
    sections.push({ status: accountStateModel.onboardingStatus.schoolInfo, label: 'School Photos', route: 'edit-photos' });
    sections.push({ status: accountStateModel.onboardingStatus.roles, label: 'Position Titles', route: 'position-titles/list' });
    sections.push({ status: accountStateModel.onboardingStatus.staff, label: 'Staff', route: 'roster/list' });
    sections.push({
        status: accountStateModel.onboardingStatus.staffPhotos,
        label: 'Staff Photos',
        route: 'roster/photos',
    });
    sections.push({ status: accountStateModel.onboardingStatus.schedules, label: 'Schedules', route: 'bell-schedule/view' });
    sections.push({
        status: accountStateModel.onboardingStatus.emergencyNumbers,
        label: 'Emergency Numbers',
        route: 'emergency-numbers/list',
    });
    sections.push({
        status: accountStateModel.onboardingStatus.maps,
        label: 'Emergency Maps',
        route: 'maps/list',
    });
    sections.push({
        status: accountStateModel.onboardingStatus.locations,
        label: 'Locations',
        route: 'locations/list',
    });
    sections.push({ status: accountStateModel.onboardingStatus.signals, label: 'Signals Nomenclature', route: 'signals/list' });
    sections.push({ status: accountStateModel.onboardingStatus.sert, label: 'SERT Nomenclature', route: 'sert/roles' });
    return sections;
};

export const getWalkthroughPages = (): PathNode[] => {
    return [
        { id: uuidv4(), label: 'School General Info', path: 'edit', isCurrent: false },
        { id: uuidv4(), label: 'School Photos', path: 'edit-photos', isCurrent: false },
        { id: uuidv4(), label: 'Position Titles', path: 'position-titles/list', isCurrent: false },
        { id: uuidv4(), label: 'Staff', path: 'roster/list', isCurrent: false },
        { id: uuidv4(), label: 'Staff Photos', path: 'roster/photos', isCurrent: false },
        { id: uuidv4(), label: 'Schedules', path: 'bell-schedule/view', isCurrent: false },
        { id: uuidv4(), label: 'Emergency Numbers', path: 'emergency-numbers/list', isCurrent: false },
        { id: uuidv4(), label: 'Emergency Maps', path: 'maps/list', isCurrent: false },
        { id: uuidv4(), label: 'Locations', path: 'locations/list', isCurrent: false },
        { id: uuidv4(), label: 'Signals Nomenclature', path: 'signals/list', isCurrent: false },
        { id: uuidv4(), label: 'SERT Nomenclature', path: 'sert/roles', isCurrent: false },
    ];
};
