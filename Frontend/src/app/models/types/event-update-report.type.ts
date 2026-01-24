export enum EventUpdateReportDamageType {
    Buildings = 'buildings',
    Infrastructure = 'infrastructure',
    UtilityProblems = 'utility_problems',
    CommunicationProblems = 'communication_problems',
    Other = 'other',
}

export enum EventUpdateReportAssistanceType {
    Water = 'water',
    Food = 'food',
    Blankets = 'blankets',
    Helpers = 'helpers',
}

export interface EventUpdateReportAssistanceRequired {
    type: EventUpdateReportAssistanceType;
    numberRequired?: number;
}
