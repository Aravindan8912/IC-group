import { v4 as uuidv4 } from 'uuid';
import { PathNode } from '../utilities/route.helper';
import { AccountStatus } from '../account/account.helper';
import { AccountStateModel } from '../account/account.state';

export const getClientStatusSections = (accountStateModel: AccountStateModel): AccountStatus[] => {
    const sections: AccountStatus[] = [];
    sections.push({ status: accountStateModel.onboardingStatus.roles, label: 'Position Titles', route: 'position-titles/list' });
    sections.push({ status: accountStateModel.onboardingStatus.signals, label: 'Signals Nomenclature', route: 'signals/list' });
    sections.push({ status: accountStateModel.onboardingStatus.sert, label: 'SERT Nomenclature', route: 'sert/roles' });
    return sections;
};

export const getClientWalkthroughPages = (): PathNode[] => {
    return [
        { id: uuidv4(), label: 'Position Titles', path: 'position-titles/list', isCurrent: false },
        { id: uuidv4(), label: 'Signals Nomenclature', path: 'signals/list', isCurrent: false },
        { id: uuidv4(), label: 'SERT Nomenclature', path: 'sert/roles', isCurrent: false },
    ];
};
