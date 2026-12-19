export type PreparednessTopic =
  | "go-bag"
  | "earthquake"
  | "fire"
  | "flood-or-typhoon"
  | "family-emergency-plan";

const approvedHazardCategories = new Map<string, string>([
  ["earthquake", "Earthquake"],
  ["fire", "Fire"],
  ["flood", "Flood"],
  ["typhoon", "Typhoon"],
  ["landslide", "Landslide"],
  ["tsunami", "Tsunami"],
  ["general preparedness", "General preparedness"],
]);
const approvedLearningGaps = new Map<string, string>([
  ["decision accuracy", "Decision accuracy"],
  ["response time", "Response time"],
  ["procedural adherence", "Procedural adherence"],
]);

export function preparednessTopic(question: string): PreparednessTopic | null {
  if (/\b(go[- ]?bag|emergency bag|gog bag|kaldero|pack|bagahe)\b|handa.*bag/i.test(question)) return "go-bag";
  if (/\bearthquake|lindol|quake\w*\b/i.test(question)) return "earthquake";
  if (/\bfire|sunog|smoke|usok\b/i.test(question)) return "fire";
  if (/\bflood|typhoon|baha|bagyo|storm|ulan\b/i.test(question)) return "flood-or-typhoon";
  if (/\bfamily|pamilya|household|emer[g]?ency plan|meeting point|contact plan\b/i.test(question)) return "family-emergency-plan";
  return null;
}

export function approvedCategories(value: unknown, category: "hazards" | "gaps") {
  if (!Array.isArray(value)) return [];
  const allowed = category === "hazards" ? approvedHazardCategories : approvedLearningGaps;
  return [...new Set(value
    .filter((item): item is string => typeof item === "string")
    .map(item => allowed.get(item.trim().toLowerCase()))
    .filter((item): item is string => Boolean(item)))].slice(0, 10);
}

