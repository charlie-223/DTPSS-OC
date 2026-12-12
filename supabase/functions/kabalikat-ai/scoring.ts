export type KabalikatScore = {
  accuracyScore: number;
  responseScore: number;
  proceduralScore: number | null;
  finalScore: number;
  readinessClass: "Need Improvement" | "Competent" | "Disaster-Ready";
  knowledgeGaps: string[];
};

export function scoreAttempt(
  isCorrect: boolean,
  responseTimeSeconds: number,
  decisionWindowSeconds: number,
  expectedStepCount: number,
  completedStepIndexes: number[],
): KabalikatScore {
  const accuracyScore = isCorrect ? 100 : 0;
  const responseScore = Math.max(
    0,
    Math.round((1 - responseTimeSeconds / decisionWindowSeconds) * 100),
  );
  const proceduralScore = expectedStepCount
    ? Math.round(completedStepIndexes.reduce(
      (count, stepIndex, position) => count + (stepIndex === position ? 1 : 0),
      0,
    ) / expectedStepCount * 100)
    : null;
  const finalScore = proceduralScore === null
    ? Math.round(accuracyScore * 0.6 + responseScore * 0.4)
    : Math.round(accuracyScore * 0.4 + responseScore * 0.25 + proceduralScore * 0.35);
  const readinessClass = accuracyScore < 50 || finalScore < 60
    ? "Need Improvement"
    : finalScore < 80 || proceduralScore === null ? "Competent" : "Disaster-Ready";
  const knowledgeGaps = [
    ...(accuracyScore < 70 ? ["Decision accuracy"] : []),
    ...(responseScore < 70 ? ["Response time"] : []),
    ...(proceduralScore !== null && proceduralScore < 70 ? ["Procedural adherence"] : []),
  ];
  return {
    accuracyScore,
    responseScore,
    proceduralScore,
    finalScore,
    readinessClass,
    knowledgeGaps,
  };
}
