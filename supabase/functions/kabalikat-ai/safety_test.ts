import { approvedCategories, preparednessTopic } from "./safety.ts";

Deno.test("FAQ topic detection is limited to supported preparedness subjects", () => {
  if (preparednessTopic("How do I prepare a Go-Bag?") !== "go-bag") {
    throw new Error("Expected Go-Bag questions to use the approved local FAQ.");
  }
  if (preparednessTopic("What is my personal account password?") !== null) {
    throw new Error("Unsupported account questions must not be answered from the FAQ.");
  }
});

Deno.test("report categories discard values outside the approved labels", () => {
  const hazards = approvedCategories(
    ["Flood", "Purok 4: Maria needs help", "Earthquake"],
    "hazards",
  );
  if (hazards.join(",") !== "Flood,Earthquake") {
    throw new Error("Only approved hazard labels may enter local report summaries.");
  }

  const gaps = approvedCategories(["Response time", "resident phone: 09171234567"], "gaps");
  if (gaps.join(",") !== "Response time") {
    throw new Error("Only approved learning-gap labels may enter local report summaries.");
  }
});
