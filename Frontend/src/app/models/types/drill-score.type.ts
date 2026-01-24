export interface ScoreSection {
    score: number;
    outOf: number;
}

export interface DrillScore {
    generalPreparedness: ScoreSection;
    generalResponse: ScoreSection;
    specificResponse: ScoreSection;
    additionalScenario1: ScoreSection;
    additionalScenario2: ScoreSection;
    additionalScenario3: ScoreSection;
    totalScore: ScoreSection;
}

export const defaultDrillScore: DrillScore = {
    generalPreparedness: { score: 0, outOf: 100 },
    generalResponse: { score: 0, outOf: 100 },
    specificResponse: { score: 0, outOf: 100 },
    additionalScenario1: { score: 0, outOf: 100 },
    additionalScenario2: { score: 0, outOf: 100 },
    additionalScenario3: { score: 0, outOf: 100 },
    totalScore: { score: 0, outOf: 100 }, // Default total score out of 100
};
