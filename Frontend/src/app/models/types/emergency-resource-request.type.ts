export enum ResourceRequestTo {
    Police = 'police',
    EMS = 'ems',
    Fire = 'fire',
    BoardOfEd = 'board_of_ed',
    CharterBoard = 'charter_board',
    HealthDepartment = 'health_department',
    ARC = 'arc',
    City = 'city',
    County = 'county',
    State = 'state',
    Other = 'other',
}

export enum ResourceType {
    LifeSafety = 'life_safety',
    ThreatToProperty = 'threat_to_property',
    HealthAndWelfare = 'health_and_welfare',
}

export enum ResourceToSupport {
    Command = 'command',
    Planning = 'planning',
    Logistics = 'logistics',
    AdministrativeAndFinance = 'administrative_and_finance',
    Operations = 'operations',
    SearchAndRescue = 'search_and_rescue',
    StudentRelease = 'student_release',
    MentalHealth = 'mental_health',
    MedicalAid = 'medical_aid',
    Communications = 'communications',
    Security = 'security',
}

export interface ResourceRequestContact {
    name: string;
    phone: string;
}
