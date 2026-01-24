import { Report } from '../models/types/reports';

const trainingSessionsReport: Report = {
    title: 'Training Sessions',
    routeLink: '../training-sessions',
    description: 'Get list of training sessions conducted',
};

const drillsReport: Report = {
    title: 'Drills',
    routeLink: '../drills',
    description: 'Get the list of drill conducted',
};

const safetyCommitteeReport: Report = {
    title: 'Safety Committee meetings',
    routeLink: '../safety-committee',
    description: 'Get the list of safety committee meetings conducted',
};

const participantsWithoutCertificateReport: Report = {
    title: 'Participants Without Certificate',
    routeLink: '../participants-without-certificate',
    description: 'Identify participants who attended training but have no certificate',
};

const certificationsWithoutTrainingReport: Report = {
    title: 'Certifications Without Training',
    routeLink: '../certifications-without-training',
    description: 'Identify staff with certifications but no related training',
};

export const AdminReportList: Report[] = [trainingSessionsReport, drillsReport, safetyCommitteeReport];

export const SchoolReportList: Report[] = [trainingSessionsReport, drillsReport, safetyCommitteeReport];
