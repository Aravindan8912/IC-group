export enum DamageLevel {
    NoDamage = 'no_damage',
    SlightDamage = 'slight_damage',
    SevereDamage = 'severe_damage',
    HazardousCondition = 'hazardous_condition',
}

export enum DamageCategory {
    Electrical = 'electrical',
    NaturalGasLinesAndWaterHeaterBoiler = 'natural_gas_lines_and_water_heater_boiler',
    Water = 'water',
    Sewer = 'sewer',
    Phone = 'phone',
    CustodialChemicals = 'custodial_chemicals',
    LabChemicals = 'lab_chemicals',
    Asbestos = 'asbestos',
    Lead = 'lead',
    SinkHoles = 'sink_holes',
    ConstructionAreas = 'construction_areas',
    DamagedBldgMatl = 'damaged_bldg_matl',
    BrokenGlass = 'broken_glass',
    Other = 'other',
}

export interface DamageAssessmentItem {
    category: DamageCategory;
    customCategoryName?: string;
    damageLevel: DamageLevel | null;
    locationNote: string;
}
