export type PersonalAnalyticsAssessment = {
  hazard: string;
  accuracy_score: number;
  response_score: number;
  procedural_score: number | null;
  final_score: number;
  readiness_class: string;
  knowledge_gaps: unknown;
  created_at: string;
};

const readinessClasses = ["Need Improvement", "Competent", "Disaster-Ready"] as const;
const allowedGaps = ["Decision accuracy", "Response time", "Procedural adherence"] as const;

function average(values: Array<number | null>) {
  const available = values.filter((value): value is number =>
    typeof value === "number" && Number.isFinite(value)
  );
  return available.length
    ? Math.round(available.reduce((total, value) => total + value, 0) / available.length)
    : null;
}

export function buildPersonalAnalytics(rows: PersonalAnalyticsAssessment[]) {
  const ordered = [...rows].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const recent = ordered.slice(-12);
  const readinessCounts = readinessClasses.map((label) => ({
    label,
    count: rows.filter((row) => row.readiness_class === label).length,
  }));
  const gapCounts = allowedGaps.map((label) => ({
    label,
    count: rows.filter((row) =>
      Array.isArray(row.knowledge_gaps) && row.knowledge_gaps.includes(label)
    ).length,
  })).filter((gap) => gap.count > 0);

  const hazardTotals = new Map<string, number[]>();
  for (const row of rows) {
    const hazard = typeof row.hazard === "string" ? row.hazard.trim().slice(0, 80) : "";
    if (!hazard || !Number.isFinite(row.final_score)) continue;
    const scores = hazardTotals.get(hazard) || [];
    scores.push(row.final_score);
    hazardTotals.set(hazard, scores);
  }

  return {
    assessmentCount: rows.length,
    averages: {
      accuracy: average(rows.map((row) => row.accuracy_score)),
      response: average(rows.map((row) => row.response_score)),
      procedure: average(rows.map((row) => row.procedural_score)),
      overall: average(rows.map((row) => row.final_score)),
    },
    readinessCounts,
    gaps: gapCounts,
    hazards: [...hazardTotals.entries()]
      .map(([label, scores]) => ({ label, average: average(scores), count: scores.length }))
      .sort((a, b) => (b.average || 0) - (a.average || 0))
      .slice(0, 8),
    trend: recent.map((row) => ({
      date: row.created_at,
      accuracy: row.accuracy_score,
      response: row.response_score,
      procedure: row.procedural_score,
      overall: row.final_score,
    })),
  };
}
