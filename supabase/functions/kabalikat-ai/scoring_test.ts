import { scoreAttempt } from "./scoring.ts";

Deno.test("scores correct decisions, quick response, and ordered procedures", () => {
  const result = scoreAttempt(true, 5, 30, 2, [0, 1]);
  if (result.accuracyScore !== 100) throw new Error("Expected full accuracy.");
  if (result.responseScore !== 83) throw new Error("Expected response score of 83.");
  if (result.proceduralScore !== 100) throw new Error("Expected full procedural adherence.");
  if (result.finalScore !== 96 || result.readinessClass !== "Disaster-Ready") {
    throw new Error("Expected a 96-point Disaster-Ready practice result.");
  }
});

Deno.test("a wrong safety decision prevents a Disaster-Ready classification", () => {
  const result = scoreAttempt(false, 0, 30, 2, [0, 1]);
  if (result.finalScore !== 60) throw new Error("Expected a 60-point rubric result.");
  if (result.readinessClass !== "Need Improvement") {
    throw new Error("A wrong safety answer must not be classified Disaster-Ready.");
  }
  if (!result.knowledgeGaps.includes("Decision accuracy")) {
    throw new Error("Expected decision accuracy to be reported as a knowledge gap.");
  }
});

Deno.test("does not award Disaster-Ready when procedural scoring is unconfigured", () => {
  const result = scoreAttempt(true, 15, 30, 0, []);
  if (result.proceduralScore !== null || result.finalScore !== 80) {
    throw new Error("Expected procedural score to be unavailable and overall score to be 80.");
  }
  if (result.readinessClass !== "Competent") {
    throw new Error("Expected the classification to remain Competent without procedure scoring.");
  }
});
