import { buildPersonalAnalytics } from "./analytics.ts";

Deno.test("personal analytics summarizes only supplied assessments", () => {
  const result = buildPersonalAnalytics([
    {
      hazard: "Fire",
      accuracy_score: 100,
      response_score: 80,
      procedural_score: 60,
      final_score: 80,
      readiness_class: "Competent",
      knowledge_gaps: ["Procedural adherence"],
      created_at: "2025-01-02T00:00:00Z",
    },
    {
      hazard: "Fire",
      accuracy_score: 0,
      response_score: 40,
      procedural_score: null,
      final_score: 16,
      readiness_class: "Need Improvement",
      knowledge_gaps: ["Decision accuracy", "Response time"],
      created_at: "2025-01-01T00:00:00Z",
    },
  ]);

  if (result.assessmentCount !== 2) throw new Error("Expected two supplied records.");
  if (result.averages.accuracy !== 50 || result.averages.procedure !== 60) {
    throw new Error("Expected null procedural scores to be excluded from averages.");
  }
  if (result.trend[0].date !== "2025-01-01T00:00:00Z") {
    throw new Error("Expected chart data to be ordered chronologically.");
  }
  if (result.gaps.length !== 3 || result.hazards[0].label !== "Fire") {
    throw new Error("Expected personal knowledge gaps and hazard scores.");
  }
  if (JSON.stringify(result).includes("scenario_id") || JSON.stringify(result).includes("resident_id")) {
    throw new Error("Analytics must not expose assessment or resident identifiers.");
  }
});

Deno.test("personal analytics returns safe empty-state values", () => {
  const result = buildPersonalAnalytics([]);
  if (result.assessmentCount !== 0 || result.trend.length || result.gaps.length || result.hazards.length) {
    throw new Error("Expected empty chart series when no assessments exist.");
  }
  if (result.averages.overall !== null) throw new Error("Expected an unavailable average.");
});
