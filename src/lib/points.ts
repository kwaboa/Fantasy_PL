export type Period = "week" | "month" | "year";

export type PointEntry = {
  id: string;
  person: 0 | 1;
  points: number;
  date: string;
  note: string;
};

function utcDate(date: string): Date {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function isoWeek(date: string): { year: number; week: number } {
  const value = utcDate(date);
  const day = value.getUTCDay() || 7;
  value.setUTCDate(value.getUTCDate() + 4 - day);
  const year = value.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil((((value.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return { year, week };
}

export function periodKey(date: string, period: Period): string {
  if (period === "year") return date.slice(0, 4);
  if (period === "month") return date.slice(0, 7);
  const { year, week } = isoWeek(date);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export function periodLabel(key: string, period: Period): string {
  if (period === "year") return key;
  if (period === "month") {
    const [year, month] = key.split("-").map(Number);
    return new Intl.DateTimeFormat("nb-NO", { month: "long", year: "numeric" })
      .format(new Date(year, month - 1, 1));
  }
  const [, year, week] = key.match(/^(\d{4})-W(\d{2})$/) ?? [];
  return year && week ? `Uke ${Number(week)}, ${year}` : key;
}

export function sumPoints(entries: PointEntry[], person: 0 | 1): number {
  return entries.reduce((sum, entry) => sum + (entry.person === person ? entry.points : 0), 0);
}

export function groupEntries(entries: PointEntry[], period: Period) {
  const groups = new Map<string, { key: string; totals: [number, number]; count: number }>();
  for (const entry of entries) {
    const key = periodKey(entry.date, period);
    const group = groups.get(key) ?? { key, totals: [0, 0] as [number, number], count: 0 };
    group.totals[entry.person] += entry.points;
    group.count += 1;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => b.key.localeCompare(a.key));
}

export type MonthlyDebt = {
  key: string;
  totals: [number, number];
  debtor: 0 | 1 | null;
  creditor: 0 | 1 | null;
};

export function monthlyDebts(entries: PointEntry[]): MonthlyDebt[] {
  return groupEntries(entries, "month").map((group) => ({
    key: group.key,
    totals: group.totals,
    debtor: group.totals[0] === group.totals[1] ? null : group.totals[0] < group.totals[1] ? 0 : 1,
    creditor: group.totals[0] === group.totals[1] ? null : group.totals[0] > group.totals[1] ? 0 : 1,
  }));
}
