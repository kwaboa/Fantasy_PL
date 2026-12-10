import test from "node:test";
import assert from "node:assert/strict";
import { groupEntries, isoWeek, periodKey, sumPoints, type PointEntry } from "./points";

const entries: PointEntry[] = [
  { id: "1", person: 0, points: 10, date: "2025-12-29", note: "" },
  { id: "2", person: 1, points: 7, date: "2025-12-31", note: "" },
  { id: "3", person: 0, points: 5, date: "2026-01-01", note: "" },
  { id: "4", person: 1, points: 3, date: "2026-02-02", note: "" },
];

test("ISO week follows the Thursday rule across New Year", () => {
  assert.deepEqual(isoWeek("2025-12-29"), { year: 2026, week: 1 });
  assert.equal(periodKey("2026-01-01", "week"), "2026-W01");
});

test("month and year keys are calendar based", () => {
  assert.equal(periodKey("2026-02-02", "month"), "2026-02");
  assert.equal(periodKey("2026-02-02", "year"), "2026");
});

test("totals and grouped totals are calculated per person", () => {
  assert.equal(sumPoints(entries, 0), 15);
  assert.equal(sumPoints(entries, 1), 10);
  const months = groupEntries(entries, "month");
  assert.deepEqual(months.find((item) => item.key === "2026-01")?.totals, [5, 0]);
});

test("monthly debt goes to the person with the most points; ties create no debt", async () => {
  const { monthlyDebts } = await import("./points");
  const debts = monthlyDebts(entries);
  const january = debts.find((item) => item.key === "2026-01");
  assert.equal(january?.debtor, 1);
  assert.equal(january?.creditor, 0);
  const tied = monthlyDebts([
    { id: "a", person: 0, points: 12, date: "2026-03-01", note: "" },
    { id: "b", person: 1, points: 12, date: "2026-03-02", note: "" },
  ]);
  assert.equal(tied[0].debtor, null);
  assert.equal(tied[0].creditor, null);
});
