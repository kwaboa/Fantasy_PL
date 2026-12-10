"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { INITIAL_STATE, type SavedState, type DrinkPurchase } from "@/lib/initial-state";
import {
  groupEntries,
  monthlyDebts,
  periodKey,
  periodLabel,
  sumPoints,
  type Period,
  type PointEntry,
} from "@/lib/points";

const STORAGE_KEY = "fantasy-pl-poeng-v1";
const DEFAULT_NAMES: [string, string] = ["Ricekrem", "Trust_the_Process?"];
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const number = (value: number) => new Intl.NumberFormat("nb-NO").format(value);
const monthName = (key: string) => periodLabel(key, "month");

type Tab = "points" | "debts" | "drinks";

function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now());
}

export default function Home() {
  const [entries, setEntries] = useState<PointEntry[]>([]);
  const [names, setNames] = useState<[string, string]>(DEFAULT_NAMES);
  const [purchases, setPurchases] = useState<DrinkPurchase[]>([]);
  const [tab, setTab] = useState<Tab>("points");
  const [period, setPeriod] = useState<Period>("week");
  const [selectedPeriod, setSelectedPeriod] = useState("");
  const [person, setPerson] = useState<0 | 1>(0);
  const [points, setPoints] = useState("");
  const [date, setDate] = useState(today);
  const [note, setNote] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState("Kobler til…");
  const lastCloudUpdate = useRef<string | null>(null);
  const skipNextSave = useRef(false);
  const saveInProgress = useRef(false);
  const localChangePending = useRef(false);
  const cloudReady = useRef(false);
  const [showAll, setShowAll] = useState(false);
  const [drinkMonth, setDrinkMonth] = useState(today().slice(0, 7));
  const [drinkBuyer, setDrinkBuyer] = useState<0 | 1>(0);
  const [drinkRecipient, setDrinkRecipient] = useState<0 | 1>(1);
  const [drinkItem, setDrinkItem] = useState("");
  const [drinkQuantity, setDrinkQuantity] = useState("1");
  const [drinkDate, setDrinkDate] = useState(today);
  const [drinkNote, setDrinkNote] = useState("");
  const [editingDrinkId, setEditingDrinkId] = useState<string | null>(null);

  function applySavedState(saved: SavedState) {
    setEntries(Array.isArray(saved.entries) ? saved.entries : []);
    const loadedNames = Array.isArray(saved.names) && saved.names.length === 2 ? [...saved.names] as [string, string] : DEFAULT_NAMES;
    if (loadedNames[0] === "Person 1") loadedNames[0] = DEFAULT_NAMES[0];
    if (loadedNames[1] === "Person 2") loadedNames[1] = DEFAULT_NAMES[1];
    setNames(loadedNames);
    setPurchases(Array.isArray(saved.purchases) ? saved.purchases : []);
  }

  function loadLocalState(): SavedState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedState;
        return { entries: Array.isArray(parsed.entries) ? parsed.entries : [], names: Array.isArray(parsed.names) && parsed.names.length === 2 ? parsed.names : DEFAULT_NAMES, purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [] };
      }
    } catch { /* Ignore invalid local data. */ }
    return INITIAL_STATE;
  }

  useEffect(() => {
    let cancelled = false;
    async function initialise() {
      const client = supabase;
      if (!client) {
        if (!cancelled) { applySavedState(loadLocalState()); setSyncStatus("Kun lokal lagring – mangler Supabase-innstillinger"); setReady(true); }
        return;
      }
      try {
        const { data, error } = await client.from("app_state").select("data, updated_at").eq("id", "main").maybeSingle();
        if (error) throw error;
        let shared = data;
        if (!shared) {
          const { data: inserted, error: insertError } = await client.from("app_state").insert({ id: "main", data: INITIAL_STATE }).select("data, updated_at").single();
          if (insertError) {
            const { data: existing, error: retryError } = await client.from("app_state").select("data, updated_at").eq("id", "main").single();
            if (retryError) throw insertError;
            shared = existing;
          } else shared = inserted;
        }
        if (cancelled) return;
        applySavedState(shared.data as SavedState);
        cloudReady.current = true;
        lastCloudUpdate.current = shared.updated_at;
        setSyncStatus("Delt data · synkronisert");
      } catch (error) {
        console.error("Supabase initialisation failed:", error);
        if (!cancelled) { applySavedState(loadLocalState()); setSyncStatus("Tilkoblingsfeil – lokale data vises"); }
      }
      if (!cancelled) setReady(true);
    }
    void initialise();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const state: SavedState = { entries, names, purchases };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (skipNextSave.current) { skipNextSave.current = false; localChangePending.current = false; return; }
    const client = supabase;
    if (!client || !cloudReady.current) return;
    localChangePending.current = true;
    setSyncStatus("Lagrer…");
    const timer = window.setTimeout(async () => {
      saveInProgress.current = true;
      try {
        const { data, error } = await client.from("app_state").upsert({ id: "main", data: state }).select("updated_at").single();
        if (error) throw error;
        lastCloudUpdate.current = data.updated_at;
        localChangePending.current = false;
        setSyncStatus("Delt data · synkronisert");
      } catch (error) {
        console.error("Supabase save failed:", error);
        setSyncStatus("Kunne ikke lagre til skyen");
      } finally { saveInProgress.current = false; }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [entries, names, purchases, ready]);

  useEffect(() => {
    const client = supabase;
    if (!ready || !client || !cloudReady.current) return;
    const timer = window.setInterval(async () => {
      if (saveInProgress.current || localChangePending.current) return;
      const { data, error } = await client.from("app_state").select("data, updated_at").eq("id", "main").single();
      if (error || !data || !data.updated_at || data.updated_at === lastCloudUpdate.current) return;
      skipNextSave.current = true;
      applySavedState(data.data as SavedState);
      lastCloudUpdate.current = data.updated_at;
      setSyncStatus("Delt data · synkronisert");
    }, 5000);
    return () => window.clearInterval(timer);
  }, [ready]);

  const groups = useMemo(() => groupEntries(entries, period), [entries, period]);
  const debts = useMemo(() => monthlyDebts(entries), [entries]);
  const currentKey = periodKey(today(), period);
  const activeKey = selectedPeriod || currentKey;
  const activeEntries = entries.filter((entry) => periodKey(entry.date, period) === activeKey);
  const totals: [number, number] = [sumPoints(activeEntries, 0), sumPoints(activeEntries, 1)];
  const difference = Math.abs(totals[0] - totals[1]);
  const leader = totals[0] === totals[1] ? null : totals[0] > totals[1] ? 0 : 1;
  const chartGroups = [...groups].slice(0, 8).reverse();
  const maxChart = Math.max(1, ...chartGroups.flatMap((group) => group.totals));
  const visibleEntries = [...activeEntries].sort((a, b) => b.date.localeCompare(a.date));
  const monthOptions = [...new Set([...debts.map((debt) => debt.key), ...purchases.map((purchase) => purchase.monthKey), today().slice(0, 7)])]
    .sort((a, b) => b.localeCompare(a));
  const recentPurchases = [...purchases].sort((a, b) => b.date.localeCompare(a.date));
  const unpaidDebts = debts.filter((debt) => {
    if (debt.debtor === null || debt.creditor === null) return false;
    return !purchases.some((purchase) => purchase.monthKey === debt.key && purchase.boughtBy === debt.debtor && purchase.forPerson === debt.creditor);
  });

  function resetPointsForm() {
    setPoints("");
    setDate(today());
    setNote("");
    setEditingId(null);
  }

  function saveEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amount = Number(points);
    if (!Number.isFinite(amount) || amount <= 0 || !date) return;
    const entry: PointEntry = { id: editingId ?? newId(), person, points: amount, date, note: note.trim() };
    setEntries((current) => editingId
      ? current.map((item) => item.id === editingId ? entry : item)
      : [...current, entry]);
    resetPointsForm();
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
      if (editingId === id) resetPointsForm();
    }
  }

  function resetDrinkForm() {
    setDrinkItem("");
    setDrinkQuantity("1");
    setDrinkDate(today());
    setDrinkNote("");
    setEditingDrinkId(null);
  }

  function saveDrink(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(drinkQuantity);
    if (!drinkItem.trim() || !Number.isInteger(quantity) || quantity < 1 || !drinkMonth || !drinkDate || drinkBuyer === drinkRecipient) return;
    const purchase: DrinkPurchase = {
      id: editingDrinkId ?? newId(),
      monthKey: drinkMonth,
      boughtBy: drinkBuyer,
      forPerson: drinkRecipient,
      item: drinkItem.trim(),
      quantity,
      date: drinkDate,
      note: drinkNote.trim(),
    };
    setPurchases((current) => editingDrinkId
      ? current.map((item) => item.id === editingDrinkId ? purchase : item)
      : [purchase, ...current]);
    resetDrinkForm();
  }

  function prepareDebtPurchase(monthKey: string, buyer: 0 | 1, recipient: 0 | 1) {
    setDrinkMonth(monthKey);
    setDrinkBuyer(buyer);
    setDrinkRecipient(recipient);
    setDrinkItem("");
    setDrinkQuantity("1");
    setDrinkDate(today());
    setDrinkNote("");
    setEditingDrinkId(null);
    setTab("drinks");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function editPurchase(purchase: DrinkPurchase) {
    setDrinkMonth(purchase.monthKey);
    setDrinkBuyer(purchase.boughtBy);
    setDrinkRecipient(purchase.forPerson);
    setDrinkItem(purchase.item);
    setDrinkQuantity(String(purchase.quantity));
    setDrinkDate(purchase.date);
    setDrinkNote(purchase.note);
    setEditingDrinkId(purchase.id);
    setTab("drinks");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deletePurchase(id: string) {
    if (window.confirm("Vil du slette dette drikkekjøpet?")) {
      setPurchases((current) => current.filter((purchase) => purchase.id !== id));
      if (editingDrinkId === id) resetDrinkForm();
    }
  }

  function exportData() {
    const content = JSON.stringify({ entries, names, purchases }, null, 2);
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
              <span className="h-2 w-2 rounded-full bg-blue-600" /> Fantasy Premier League <span className="ml-1 normal-case tracking-normal text-slate-400">· {syncStatus}</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">Poengkampen</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
              Poengduell, månedlige drikkeregninger og full oversikt over hvem som har spandert.
            </p>
          </div>
          <button onClick={exportData} className="btn-secondary self-start sm:self-auto" disabled={!entries.length && !purchases.length}>
            Last ned sikkerhetskopi
          </button>
        </header>

        <nav className="mb-6 flex flex-wrap gap-2" aria-label="Hovedmeny">
          <button className={tab === "points" ? "nav-tab nav-tab-active" : "nav-tab"} onClick={() => setTab("points")}>Poeng</button>
          <button className={tab === "debts" ? "nav-tab nav-tab-active" : "nav-tab"} onClick={() => setTab("debts")}>Drikkeregnskap</button>
          <button className={tab === "drinks" ? "nav-tab nav-tab-active" : "nav-tab"} onClick={() => setTab("drinks")}>Registrer drikke</button>
        </nav>

        {tab === "points" && (
          <>
            <section className="mb-6 grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
              <div className="panel p-5 sm:p-6">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div><p className="eyebrow">Ny registrering</p><h2 className="mt-1 text-xl font-semibold text-slate-900">{editingId ? "Rediger poeng" : "Legg til poeng"}</h2></div>
                  {editingId && <button className="text-sm font-medium text-slate-500 hover:text-slate-900" onClick={resetPointsForm}>Avbryt</button>}
                </div>
                <form onSubmit={saveEntry} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <label className="field-label">Person
                      <select className="field-input mt-1" value={person} onChange={(event) => setPerson(Number(event.target.value) as 0 | 1)}>
                        <option value={0}>{names[0]}</option><option value={1}>{names[1]}</option>
                      </select>
                    </label>
                    <label className="field-label">Poeng
                      <input className="field-input mt-1" type="number" min="1" step="1" required placeholder="F.eks. 68" value={points} onChange={(event) => setPoints(event.target.value)} />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="field-label">Dato<input className="field-input mt-1" type="date" required value={date} onChange={(event) => setDate(event.target.value)} /></label>
                    <label className="field-label">Notat <span className="font-normal text-slate-400">(valgfritt)</span><input className="field-input mt-1" type="text" maxLength={80} placeholder="F.eks. Gameweek 12" value={note} onChange={(event) => setNote(event.target.value)} /></label>
                  </div>
                  <button className="btn-primary w-full" type="submit">{editingId ? "Lagre endringer" : "＋ Registrer poeng"}</button>
                </form>
              </div>

              <div className="panel p-5 sm:p-6">
                <p className="eyebrow">Sammenlign</p><h2 className="mt-1 text-xl font-semibold text-slate-900">Hvem leder?</h2>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {[0, 1].map((index) => (
                    <div key={index} className={`rounded-2xl p-4 ${index === 0 ? "bg-blue-50" : "bg-violet-50"}`}>
                      <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Navn</label>
                      <input aria-label={`Navn på person ${index + 1}`} className="mt-1 w-full border-0 border-b border-slate-200 bg-transparent px-0 py-1 text-sm font-semibold text-slate-800 outline-none focus:border-blue-500" value={names[index]} onChange={(event) => updateName(index as 0 | 1, event.target.value)} maxLength={32} />
                      <p className={`mt-4 text-2xl font-bold tabular-nums sm:text-3xl ${index === 0 ? "text-blue-700" : "text-violet-700"}`}>{number(totals[index as 0 | 1])}</p>
                      <p className="mt-1 text-xs text-slate-500">poeng i valgt periode</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
                  <span className="text-slate-500">{leader === null ? "Det står likt!" : `${names[leader]} leder med`}</span>
                  <strong className="text-slate-900">{leader === null ? "—" : `${number(difference)} poeng`}</strong>
                </div>
              </div>
            </section>

            <section className="panel mb-6 p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div><p className="eyebrow">Poenghistorikk</p><h2 className="mt-1 text-xl font-semibold text-slate-900">Utvikling over tid</h2></div>
                <div className="segmented" role="group" aria-label="Velg tidsperiode">
                  {(["week", "month", "year"] as Period[]).map((value) => (
                    <button key={value} onClick={() => { setPeriod(value); setSelectedPeriod(""); }} className={period === value ? "segment-active" : "segment"}>
                      {value === "week" ? "Uke" : value === "month" ? "Måned" : "År"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <label className="field-label max-w-xs">Vis periode<select className="field-input mt-1" value={activeKey} onChange={(event) => setSelectedPeriod(event.target.value)}>{periodOptions.map((key) => <option key={key} value={key}>{periodLabel(key, period)}</option>)}</select></label>
                <div className="flex gap-4 text-xs text-slate-500"><span className="inline-flex items-center gap-2"><i className="legend-dot bg-blue-600" />{names[0]}</span><span className="inline-flex items-center gap-2"><i className="legend-dot bg-violet-500" />{names[1]}</span></div>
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
              ) : <div className="mt-6 rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-400">Registrer poeng for å se utviklingen her.</div>}
            </section>

            <section className="panel overflow-hidden">
              <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div><p className="eyebrow">Registreringer</p><h2 className="mt-1 text-xl font-semibold text-slate-900">{periodLabel(activeKey, period)}</h2></div>
                <p className="text-sm text-slate-500">{visibleEntries.length} registreringer · {number(totals[0] + totals[1])} poeng totalt</p>
              </div>
              {visibleEntries.length ? (
                <div className="divide-y divide-slate-100">
                  {(showAll ? visibleEntries : visibleEntries.slice(0, 6)).map((entry) => (
                    <div key={entry.id} className="flex items-center gap-3 px-5 py-4 sm:px-6">
                      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${entry.person === 0 ? "bg-blue-50 text-blue-700" : "bg-violet-50 text-violet-700"}`}>{names[entry.person].slice(0, 1).toUpperCase()}</div>
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-800">{names[entry.person]}</p><p className="truncate text-xs text-slate-400">{new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", year: "numeric" }).format(new Date(entry.date + "T12:00:00"))}{entry.note ? ` · ${entry.note}` : ""}</p></div>
                      <strong className="whitespace-nowrap text-sm tabular-nums text-slate-900">+{number(entry.points)}</strong>
                      <button aria-label="Rediger registrering" title="Rediger" onClick={() => editEntry(entry)} className="icon-button">✎</button>
                      <button aria-label="Slett registrering" title="Slett" onClick={() => deleteEntry(entry.id)} className="icon-button text-rose-500 hover:bg-rose-50">×</button>
                    </div>
                  ))}
                  {visibleEntries.length > 6 && <button className="w-full px-5 py-3 text-sm font-semibold text-blue-700 hover:bg-slate-50" onClick={() => setShowAll((value) => !value)}>{showAll ? "Vis færre" : `Vis alle ${visibleEntries.length} registreringer`}</button>}
                </div>
              ) : <div className="px-5 py-12 text-center"><p className="font-semibold text-slate-700">Ingen poeng registrert i denne perioden</p><p className="mt-1 text-sm text-slate-400">Legg til den første registreringen i skjemaet over.</p></div>}
            </section>
          </>
        )}

        {tab === "debts" && (
          <section className="panel overflow-hidden">
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <p className="eyebrow">Månedlig drikkeregnskap</p>
              <h2 className="mt-1 text-xl font-semibold text-slate-900">Hvem skylder hvem?</h2>
              <p className="mt-2 text-sm text-slate-500">Den som har færrest poeng i en måned, skylder vinneren én drikke. Lik poengsum betyr ingen skyld.</p>
              <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-500"><span>{unpaidDebts.length} utestående måneder</span><span>{debts.length - unpaidDebts.length} gjort opp / uavgjort</span></div>
            </div>
            {debts.length ? (
              <div className="divide-y divide-slate-100">
                {debts.map((debt) => {
                  const settled = debt.debtor !== null && debt.creditor !== null && purchases.some((purchase) => purchase.monthKey === debt.key && purchase.boughtBy === debt.debtor && purchase.forPerson === debt.creditor);
                  return (
                    <div key={debt.key} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{monthName(debt.key)}</h3><span className={settled || debt.debtor === null ? "status-paid" : "status-due"}>{debt.debtor === null ? "Uavgjort" : settled ? "Gjort opp" : "Utestående"}</span></div>
                        <p className="mt-1 text-sm text-slate-600">{debt.debtor === null ? "Ingen skylder drikke denne måneden." : <><strong>{names[debt.debtor]}</strong> skylder <strong>{names[debt.creditor as 0 | 1]}</strong> drikke for {monthName(debt.key)}.</>}</p>
                        <p className="mt-1 text-xs text-slate-400">{names[0]}: {number(debt.totals[0])} poeng · {names[1]}: {number(debt.totals[1])} poeng</p>
                      </div>
                      {debt.debtor !== null && debt.creditor !== null && !settled && <button className="btn-secondary self-start sm:self-auto" onClick={() => prepareDebtPurchase(debt.key, debt.debtor as 0 | 1, debt.creditor as 0 | 1)}>Registrer oppgjør</button>}
                    </div>
                  );
                })}
              </div>
            ) : <div className="px-5 py-12 text-center"><p className="font-semibold text-slate-700">Ingen månedlige resultater ennå</p><p className="mt-1 text-sm text-slate-400">Registrer poeng for å beregne hvem som skylder drikke.</p></div>}
          </section>
        )}

        {tab === "drinks" && (
          <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <section className="panel p-5 sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3"><div><p className="eyebrow">Drikkekjøp</p><h2 className="mt-1 text-xl font-semibold text-slate-900">{editingDrinkId ? "Rediger kjøp" : "Registrer kjøp"}</h2></div>{editingDrinkId && <button className="text-sm font-medium text-slate-500" onClick={resetDrinkForm}>Avbryt</button>}</div>
              <form onSubmit={saveDrink} className="space-y-4">
                <label className="field-label">Hva ble kjøpt?<input className="field-input mt-1" type="text" required maxLength={80} placeholder="F.eks. 6-pakning, kaffe eller øl" value={drinkItem} onChange={(event) => setDrinkItem(event.target.value)} /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="field-label">Antall<input className="field-input mt-1" type="number" min="1" step="1" required value={drinkQuantity} onChange={(event) => setDrinkQuantity(event.target.value)} /></label>
                  <label className="field-label">Dato<input className="field-input mt-1" type="date" required value={drinkDate} onChange={(event) => setDrinkDate(event.target.value)} /></label>
                </div>
                <label className="field-label">Gjelder måneden<select className="field-input mt-1" value={drinkMonth} onChange={(event) => setDrinkMonth(event.target.value)}>{monthOptions.map((key) => <option key={key} value={key}>{monthName(key)}</option>)}</select></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="field-label">Kjøpt av<select className="field-input mt-1" value={drinkBuyer} onChange={(event) => setDrinkBuyer(Number(event.target.value) as 0 | 1)}><option value={0}>{names[0]}</option><option value={1}>{names[1]}</option></select></label>
                  <label className="field-label">Til<select className="field-input mt-1" value={drinkRecipient} onChange={(event) => setDrinkRecipient(Number(event.target.value) as 0 | 1)}><option value={0}>{names[0]}</option><option value={1}>{names[1]}</option></select></label>
                </div>
                <label className="field-label">Notat <span className="font-normal text-slate-400">(valgfritt)</span><input className="field-input mt-1" type="text" maxLength={100} placeholder="F.eks. kjøpt på kampdag" value={drinkNote} onChange={(event) => setDrinkNote(event.target.value)} /></label>
                {drinkBuyer === drinkRecipient && <p className="text-xs text-rose-600">Velg to forskjellige personer.</p>}
                <button className="btn-primary w-full" type="submit">{editingDrinkId ? "Lagre endringer" : "＋ Lagre drikkekjøp"}</button>
              </form>
            </section>
            <section className="panel overflow-hidden">
              <div className="border-b border-slate-100 p-5 sm:p-6"><p className="eyebrow">Historikk</p><h2 className="mt-1 text-xl font-semibold text-slate-900">Registrerte drikkekjøp</h2><p className="mt-1 text-sm text-slate-500">{purchases.length} kjøp registrert</p></div>
              {recentPurchases.length ? (
                <div className="divide-y divide-slate-100">
                  {recentPurchases.map((purchase) => (
                    <div key={purchase.id} className="flex items-start gap-3 px-5 py-4 sm:px-6">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-lg">🥤</div>
                      <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{purchase.item} <span className="font-normal text-slate-500">× {purchase.quantity}</span></p><p className="mt-1 text-xs text-slate-500">{names[purchase.boughtBy]} kjøpte til {names[purchase.forPerson]} · {new Intl.DateTimeFormat("nb-NO", { day: "numeric", month: "short", year: "numeric" }).format(new Date(purchase.date + "T12:00:00"))}</p><p className="mt-1 text-xs text-slate-400">Oppgjør for {monthName(purchase.monthKey)}{purchase.note ? ` · ${purchase.note}` : ""}</p></div>
                      <button aria-label="Rediger drikkekjøp" title="Rediger" onClick={() => editPurchase(purchase)} className="icon-button">✎</button>
                      <button aria-label="Slett drikkekjøp" title="Slett" onClick={() => deletePurchase(purchase.id)} className="icon-button text-rose-500 hover:bg-rose-50">×</button>
                    </div>
                  ))}
                </div>
              ) : <div className="px-5 py-12 text-center"><p className="font-semibold text-slate-700">Ingen drikkekjøp registrert</p><p className="mt-1 text-sm text-slate-400">Registrer et kjøp for å holde oversikt over hva som er spandert.</p></div>}
            </section>
          </div>
        )}

        <footer className="px-2 py-6 text-center text-xs text-slate-400">
          Poeng og drikkekjøp deles mellom alle som bruker lenken. Alle med tilgang kan registrere, endre og slette data. Last ned en sikkerhetskopi ved behov.
        </footer>
      </div>
    </main>
  );
}
