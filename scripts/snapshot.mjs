import { readFileSync, writeFileSync } from "node:fs";
const report = JSON.parse(readFileSync("test-results/results.json", "utf8"));
function cases(suite) {
  return [
    ...(suite.specs || []).map((spec) => ({
      name: spec.title,
      suite: spec.file.includes("router")
        ? "Router"
        : spec.file.includes("users")
          ? "API"
          : spec.title.startsWith("selector")
            ? "Recovery"
            : "Browser",
      status: spec.tests[0].results.at(-1).status,
      ms: spec.tests[0].results.at(-1).duration,
    })),
    ...(suite.suites || []).flatMap(cases),
  ];
}
const rows = cases(report);
if (
  !rows.length ||
  report.errors.length ||
  rows.some((x) => x.status !== "passed")
)
  throw Error("A complete passing run is required");
writeFileSync(
  "demo/results.json",
  JSON.stringify(
    { date: report.stats.startTime, duration: report.stats.duration, rows },
    null,
    2,
  ) + "\n",
);
