"use client";

import { useEffect, useMemo, useState } from "react";
import {
  groupEntries,
  periodKey,
  periodLabel,
  sumPoints,
  type Period,
  type PointEntry,
} from "@/lib/points";

const STORAGE_KEY = "fantasy-pl-poeng-v1";
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const number = (value: number) => new Intl.NumberFormat("nb-NO").format(value);

type SavedState = { entries: PointEntry[]; names: [string, string] };

export default function Home() {
  const [entries, setEntries] = useState<PointEntry[]>([]);
  const [names, setNames] = useState<[string, string]>(["Person 1", "Person 2"]);
  const [period, setPeriod] = useState<Period>("week");
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [person, setPerson] = useState<0 | 1>(0);
  const [points, setPoints] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SavedState;
        if (Array.isArray(parsed.entries)) setEntries(parsed.entries);
        if (Array.isArray(parsed.names) && parsed.names.length === 2) {
          setNames(parsed.names);
        }
      }
    } catch {
      // Ignore invalid local data and start with an empty list.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify({ entries, names }));
  }, [entries, names, ready]);

  const groups = useMemo(() => groupEntries(entries, period), [entries, period]);
  const currentKey = periodKey(today(), period);
  const activeKey = selectedPeriod || currentKey;
  const activeEntries = entries.filter((entry) => periodKey(entry.date, period) === activeKey);
  const totals: [number, number] = [sumPoints(activeEntries, 0), sumPoints(activeEntries, 1)];
  const allTotals: [number, number] = [sumPoints(entries, 0), sumPoints(entries, 1)];
  const difference = Math.abs(totals[0] - totals[1]);
  const leader = totals[0] === totals[1] ? null : totals[0] > totals[1] ? 0 : 1;
  const chartGroups = [...groups].slice(0, 8).reverse();
  const maxChart = Math.max(1, ...chartGroups.flatMap((group) => group.totals));
  const visibleEntries = [...activeEntries].sort((a, b) => b.date.localeCompare(a.date));

  function resetForm() {
    setPoints("");
    setDate(today());
    setNote("");
    setEditingId(null);
  }

  function saveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(points);
    if (!Number.isFinite(amount) || amount <= 0 || !date) return;
    const entry: PointEntry = {
      id: editingId ?? (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now())),
      person,
      points: amount,
      date,
      note: note.trim(),
    };
    setEntries((current) => editingId
      ? current.map((item) => item.id === editingId ? entry : item)
      : [...current, entry]);
    resetForm();
  }

  function editEntry(entry: PointEntry) {
    setPerson(entry.person);
    setPoints(String(entry.points));
    setDate(entry.date);
    setNote(entry.note);
    setEditingId(entry.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteEntry(id: string) {
    if (window.confirm("Vil du slette denne registreringen?")) {
      setEntries((current) => current.filter((entry) => entry.id !== id));
      if (editingId === id) resetForm();
    }
  }

  function exportData() {
    const content = JSON.stringify({ entries, names }, null, 2);
    const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "fantasy-pl-poeng-backup.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function updateName(index: 0 | 1, value: string) {
    setNames((current) => {
      const next: [string, string] = [...current];
      next[index] = value;
      return next;
    });
  }

  const periodOptions = groups.map((group) => group.key);
  if (!periodOptions.includes(currentKey)) periodOptions.unshift(currentKey);

  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-blue-700 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-blue-600" /> Fantasy Premier League
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Poengkampen</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Hold oversikt over poengene. Se hvem som leder – denne uken, denne måneden og gjennom året.
            </p>
          </div>
          <button onClick={exportData} className="btn-secondary self-start sm:self-auto" disabled={!entries.length}>
            Last ned sikkerhetskopi
          </button>
        </header>

        <section className="mb-6 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="panel p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Ny registrering</p>
                <h2 className="mt-1 text-xl font-semibold text-slate-900">{editingId ? "Rediger poeng" : "Legg til poeng"}</h2>
              </div>
              {editingId && <button className="text-sm font-medium text-slate-500 hover:text-slate-900" onClick={resetForm}>Avbryt</button>}
            </div>
            <form onSubmit={saveEntry} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <label className="field-label">Person
                  <select className="field-input mt-1" value={person} onChange={(event) => setPerson(Number(event.target.value) as 0 | 1)}>
                    <option value={0}>{names[0] || "Person 1"}</option>
                    <option value={1}>{names[1] || "Person 2"}</option>
                  </select>
                </label>
                <label className="field-label">Poeng
                  <input className="field-input mt-1" type="number" min="1" step="1" required placeholder="F.eks. 68" value={points} onChange={(event) => setPoints(event.target.value)} />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="field-label">Dato
                  <input className="field-input mt-1" type="date" required value={date} onChange={(event) => setDate(event.target.value)} />
                </label>
                <label className="field-label">Notat <span className="font-normal text-slate-400">(valgfritt)</span>
                  <input className="field-input mt-1" type="text" maxLength={80} placeholder="F.eks. Gameweek 12" value={note} onChange={(event) => setNote(event.target.value)} />
                </label>
              </div>
              <button className="btn-primary w-full" type="submit">{editingId ? "Lagre endringer" : "＋ Registrer poeng"}</button>
            </form>
          </div>

          <div className="panel p-5 sm:p-6">
            <p className="eyebrow">Sammenlign</p>
            <h2 className="mt-1 text-xl font-semibold text-slate-900">Hvem leder?</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {[0, 1].map((index) => (
                <div key={index} className={`rounded-2xl p-4 ${index === 0 ? "bg-blue-50" : "bg-violet-50"}`}>
                  <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Navn</label>
                  <input aria-label={`Navn på person ${index + 1}`} className="mt-1 w-full border-0 border-b border-slate-200 bg-transparent px-0 py-1 text-sm font-semibold text-slate-800 outline-none focus:border-blue-500" value={names[index]} onChange={(event) => updateName(index as 0 | 1, event.target.value)} maxLength={24} />
                  <p className={`mt-4 text-2xl font-bold tabular-nums sm:text-3xl ${index === 0 ? "text-blue-700" : "text-violet-700"}`}>{number(totals[index as 0 | 1])}</p>
                  <p className="mt-1 text-xs text-slate-500">poeng i valgt periode</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
              <span className="text-slate-500">{leader === null ? "Det står likt!" : `${names[leader] || `Person ${leader + 1}`} leder med`}</span>
              <strong className="text-slate-900">{leader === null ? "—" : `${number(difference)} poeng`}</strong>
            </div>
          </div>
        </section>

        <section className="panel mb-6 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="eyebrow">Poenghistorikk</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">Utvikling over tid</h2>
            </div>
            <div className="segmented" role="group" aria-label="Velg tidsperiode">
              {(["week", "month", "year"] as Period[]).map((value) => (
                <button key={value} onClick={() => { setPeriod(value); setSelectedPeriod(""); }} className={period === value ? "segment-active" : "segment"}>
                  {value === "week" ? "Uke" : value === "month" ? "Måned" : "År"}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <label className="field-label max-w-xs">Vis periode
              <select className="field-input mt-1" value={activeKey} onChange={(event) => setSelectedPeriod(event.target.value)}>
                {periodOptions.map((key) => <option key={key} value={key}>{periodLabel(key, period)}</option>)}
              </select>
            </label>
            <div className="flex gap-4 text-xs text-slate-500">
              <span className="inline-flex items-center gap-2"><i className="legend-dot bg-blue-600" />{names[0] || "Person 1"}</span>
              <span className="inline-flex items-center gap-2"><i className="legend-dot bg-violet-500" />{names[1] || "Person 2"}</span>
            </div>
          </div>
          {chartGroups.length ? (
            <div className="mt-6">
              <div className="flex h-48 items-end gap-2 border-b border-slate-100 pb-2 sm:gap-4">
                {chartGroups.map((group) => (
                  <div key={group.key} className="flex h-full min-w-0 flex-1 flex-col justify-end">
                    <div className="flex h-[calc(100%-22px)] items-end justify-center gap-1">
                      <div title={`${names[0]}: ${number(group.totals[0])}`} className="chart-bar bg-blue-600" style={{ height: `${Math.max(group.totals[0] ? 4 : 0, group.totals[0] / maxChart * 100)}%` }} />
                      <div title={`${names[1]}: ${number(group.totals[1])}`} className="chart-bar bg-violet-500" style={{ height: `${Math.max(group.totals[1] ? 4 : 0, group.totals[1] / maxChart * 100)}%` }} />
                    </div>
                    <span className="mt-2 truncate text-center text-[10px] text-slate-400 sm:text-xs">{periodLabel(group.key, period)}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-400">Viser de siste {chartGroups.length} periodene med registrerte poeng.</p>
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-400">Registrer poeng for å se utviklingen her.</div>
          )}
        </section>

        <section className="panel overflow-hidden">
          <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <p className="eyebrow">Registreringer</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">{periodLabel(activeKey, period)}</h2>
            </div>
            <p className="text-sm text-slate-500">{visibleEntries.length} registreringer · {number(totals[0] + totals[1])} poeng totalt</p>
          </div>
          {visibleEntries.length ? (
            <div className="divide-y divide-slate-100">
              {(showAll ? visibleEntries : visibleEntries.slice(0, 6)).map((entry) => (
                <div key={entry.id} className="flex items-center gap-3 px-5 py-4 sm:px-6">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${entry.person === 0 ? "bg-blue-50 text-blue-700" : "bg-violet-50 text-violet-700"}`}>{(names[entry.person] || `P${entry.person + 1}`).slice(0, 1).toUpperCase()}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">{names[entry.person] || `Person ${entry.person + 1}`}</p>
                    <p className="truncate text-xs text-slate-400">{new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", year: "numeric" }).format(new Date(entry.date + "T12:00:00"))}{entry.note ? ` · ${entry.note}` : ""}</p>
                  </div>
                  <strong className="whitespace-nowrap text-sm tabular-nums text-slate-900">+{number(entry.points)}</strong>
                  <button aria-label="Rediger registrering" title="Rediger" onClick={() => editEntry(entry)} className="icon-button">✎</button>
                  <button aria-label="Slett registrering" title="Slett" onClick={() => deleteEntry(entry.id)} className="icon-button text-rose-500 hover:bg-rose-50">×</button>
                </div>
              ))}
              {visibleEntries.length > 6 && <button className="w-full px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-slate-50" onClick={() => setShowAll((value) => !value)}>{showAll ? "Vis færre" : `Vis alle ${visibleEntries.length} registreringer`}</button>}
            </div>
          ) : (
            <div className="px-5 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-xl">＋</div>
              <p className="mt-3 font-semibold text-slate-700">Ingen poeng registrert i denne perioden</p>
              <p className="mt-1 text-sm text-slate-400">Legg til den første registreringen i skjemaet over.</p>
            </div>
          )}
        </section>

        <footer className="px-2 py-6 text-center text-xs text-slate-400">
          Data lagres kun i denne nettleseren. Last ned en sikkerhetskopi for å ta vare på registreringene.
        </footer>
      </div>
    </main>
  );
}
