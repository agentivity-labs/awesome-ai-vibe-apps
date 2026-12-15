// Saved analyses, their versions, comments and alerts. With the workspace connected they live in the team's four tables
// (mc_analyses, mc_versions, mc_comments, mc_alerts), through the app's small server. Without it, they stay in this browser.
// Replayed analyses (past dates) are a local exercise: they always stay in the browser.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { AgentivityClient, type DataTableRow } from '@agentivity-labs/sdk-react';
import type { Analysis } from './analyze.js';
import { type Candle, tfSeconds } from './market';
import { contextOf, oneLine, type PlanContext } from './explain';
import { CONNECTED } from './DeskChat';

export type Saved = {
  id: string; symbol: string; timeframe: string; side: 'short' | 'long'; withTrend: boolean;
  entryLo: number; entryHi: number; stop: number; target: number; rr: number; lastAtSave: number;
  savedAt: number; replayed?: boolean; version: number; context?: PlanContext; status?: string;
};
export type Outcome = { status: 'waiting' | 'triggered' | 'target' | 'stop' | 'expired'; r: number | null; at?: number; enteredAt?: number };
export type Alert = { id: string; symbol: string; dir: 'above' | 'below'; level: number; label: string; source: string; analysisId?: string; createdAt: number; firedAt?: number; on: boolean };
export type Version = { id: string; version: number; whatChanged: string; entryLo: number; entryHi: number; stop: number; target: number; rr: number; at: number };
export type Comment = { id: string; author: string; text: string; at: number };

const env = import.meta.env;
const T = { analyses: env.VITE_MC_ANALYSES_TABLE_ID ?? '', versions: env.VITE_MC_VERSIONS_TABLE_ID ?? '', comments: env.VITE_MC_COMMENTS_TABLE_ID ?? '', alerts: env.VITE_MC_ALERTS_TABLE_ID ?? '' };
/** True when saves go to the team's tables. */
export const IN_WORKSPACE = CONNECTED && !!(T.analyses && T.versions && T.comments && T.alerts);
const tables = new AgentivityClient({ baseUrl: `${location.origin}/agentivity/data` }).dataTables;

// Who saved: no accounts, so each browser keeps its own id and sees its own analyses.
const ME = localStorage.getItem('mc.me') ?? (() => { const id = crypto.randomUUID(); localStorage.setItem('mc.me', id); return id; })();

const KEY_A = 'mc.analyses', KEY_L = 'mc.alerts', KEY_R = 'mc.replays', KEY_V = 'mc.versions', KEY_C = 'mc.comments';
const read = <T,>(k: string): T[] => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } };
const keep = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v));

type State = { analyses: Saved[]; replays: Saved[]; alerts: Alert[]; ready: boolean; error?: string };
// Replays used to be kept with the saved analyses: they move to their own list.
const legacy = read<Saved>(KEY_A);
let state: State = {
  analyses: IN_WORKSPACE ? [] : legacy.filter(x => !x.replayed), replays: [...read<Saved>(KEY_R), ...legacy.filter(x => x.replayed)],
  alerts: IN_WORKSPACE ? [] : read<Alert>(KEY_L), ready: !IN_WORKSPACE,
};
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  if (!IN_WORKSPACE) { keep(KEY_A, state.analyses); keep(KEY_L, state.alerts); }
  keep(KEY_R, state.replays);
  listeners.forEach(f => f());
};
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
const fail = (e: unknown) => set({ error: `Could not reach the workspace: ${e instanceof Error ? e.message : String(e)}` });

const iso = (s: number) => new Date(s * 1000).toISOString();
const secs = (v: unknown) => (v ? Math.floor(Date.parse(String(v)) / 1000) : 0);
const json = <T,>(v: unknown): T | undefined => { try { return typeof v === 'string' && v ? JSON.parse(v) : (v as T) ?? undefined; } catch { return undefined; } };

function fromRow(r: DataTableRow): Saved {
  const ctx = json<PlanContext>(r.facts);
  return {
    id: String(r.id), symbol: String(r.symbol), timeframe: String(r.timeframe), side: r.side === 'long' ? 'long' : 'short', withTrend: ctx?.withTrend ?? true,
    entryLo: Number(r.entry_lo), entryHi: Number(r.entry_hi), stop: Number(r.stop), target: Number(r.target), rr: Number(r.rr),
    lastAtSave: ctx?.last ?? 0, savedAt: secs(r.candles_at), version: Number(r.version) || 1, context: ctx, status: r.status ? String(r.status) : undefined,
  };
}
const alertFromRow = (r: DataTableRow): Alert => ({
  id: String(r.id), symbol: String(r.symbol), dir: r.direction === 'below' ? 'below' : 'above', level: Number(r.level), label: String(r.label ?? ''),
  analysisId: r.source_analysis_id ? String(r.source_analysis_id) : undefined, source: r.source_analysis_id ? 'From a saved plan' : 'Set by you',
  createdAt: secs(r.createdAt), firedAt: r.fired_at ? secs(r.fired_at) : undefined, on: r.active !== false,
});

// The first read of the tables.
if (IN_WORKSPACE) {
  Promise.all([
    tables.listRowsPage(T.analyses, { where: [{ column: 'user', op: '=', value: ME }], orderBy: 'id desc', limit: 300 }),
    tables.listRowsPage(T.alerts, { where: [{ column: 'user', op: '=', value: ME }], orderBy: 'id desc', limit: 300 }),
  ]).then(([a, l]) => set({ analyses: a.rows.map(fromRow), alerts: l.rows.map(alertFromRow), ready: true }))
    .catch(e => { fail(e); set({ ready: true }); });
}

export function useStore<T>(key: 'analyses' | 'alerts'): T[] {
  const s = useSyncExternalStore(subscribe, () => state);
  return (key === 'alerts' ? s.alerts : [...s.analyses, ...s.replays]) as T[];
}
export const useStoreState = () => { const s = useSyncExternalStore(subscribe, () => state); return { ready: s.ready, error: s.error }; };

const firstVersion = (s: Saved): Version => ({ id: crypto.randomUUID(), version: 1, whatChanged: 'First plan, made by the copilot from the candles.', entryLo: s.entryLo, entryHi: s.entryHi, stop: s.stop, target: s.target, rr: s.rr, at: s.savedAt });

/** Saves a plan of the analysis: the analysis and its first version; in the workspace, a row in each table. */
export async function saveAnalysis(a: Analysis, side: 'short' | 'long'): Promise<Saved | null> {
  const sc = a.scenarios[side]; const ctx = contextOf(a, side); if (!sc.available || !ctx) return null;
  const s: Saved = { id: crypto.randomUUID(), symbol: a.symbol, timeframe: a.timeframe, side, withTrend: sc.withTrend, entryLo: sc.entry.lo, entryHi: sc.entry.hi,
    stop: sc.stop, target: sc.target, rr: sc.rr, lastAtSave: a.last, savedAt: Math.floor(Date.parse(a.at) / 1000), version: 1, context: ctx, status: 'waiting' };
  if (!IN_WORKSPACE) {
    set({ analyses: [s, ...state.analyses] });
    keep(KEY_V, [...read(KEY_V), { analysisId: s.id, ...firstVersion(s) }]);
    return s;
  }
  try {
    const now = new Date().toISOString();
    const row = await tables.insertRow(T.analyses, {
      user: ME, symbol: s.symbol, timeframe: s.timeframe, side, status: 'waiting', version: 1, entry_lo: s.entryLo, entry_hi: s.entryHi, stop: s.stop,
      target: s.target, rr: s.rr, confidence: sc.timeframesAgree, summary: oneLine(ctx), facts: JSON.stringify(ctx),
      drawings: JSON.stringify(a.drawings.filter(d => d.kind !== 'line')), candles_at: iso(s.savedAt), created_at: now, updated_at: now,
    });
    const saved = fromRow(row);
    await tables.insertRow(T.versions, { analysis_id: saved.id, version: 1, what_changed: firstVersion(s).whatChanged, entry_lo: s.entryLo, entry_hi: s.entryHi, stop: s.stop, target: s.target, rr: s.rr, created_at: now });
    set({ analyses: [saved, ...state.analyses], error: undefined });
    return saved;
  } catch (e) { fail(e); return null; }
}

/** A new version of a saved plan: the copilot's plan on today's candles, with what changed. */
export async function addVersion(s: Saved, a: Analysis): Promise<string> {
  const sc = a.scenarios[s.side]; const ctx = contextOf(a, s.side);
  if (!sc.available || !ctx) return `No ${s.side} plan on today's candles: ${'why' in sc ? sc.why : ''}.`;
  const diff = ([['zone', `${s.entryLo}–${s.entryHi}`, `${sc.entry.lo}–${sc.entry.hi}`], ['stop', s.stop, sc.stop], ['target', s.target, sc.target]] as const)
    .filter(([, x, y]) => String(x) !== String(y)).map(([k, x, y]) => `${k} ${x} → ${y}`);
  if (!diff.length) return 'The candles since the save do not change the plan.';
  const what = `Updated on the latest candles: ${diff.join(', ')}.`, version = s.version + 1, now = new Date().toISOString();
  const patch: Partial<Saved> = { entryLo: sc.entry.lo, entryHi: sc.entry.hi, stop: sc.stop, target: sc.target, rr: sc.rr, version, context: ctx, withTrend: sc.withTrend };
  if (IN_WORKSPACE) {
    try {
      await tables.updateRow(T.analyses, Number(s.id), { version, entry_lo: sc.entry.lo, entry_hi: sc.entry.hi, stop: sc.stop, target: sc.target, rr: sc.rr, facts: JSON.stringify(ctx), summary: oneLine(ctx), updated_at: now });
      await tables.insertRow(T.versions, { analysis_id: s.id, version, what_changed: what, entry_lo: sc.entry.lo, entry_hi: sc.entry.hi, stop: sc.stop, target: sc.target, rr: sc.rr, created_at: now });
    } catch (e) { fail(e); return 'Could not save the new version.'; }
  } else keep(KEY_V, [...read(KEY_V), { analysisId: s.id, id: crypto.randomUUID(), version, whatChanged: what, entryLo: sc.entry.lo, entryHi: sc.entry.hi, stop: sc.stop, target: sc.target, rr: sc.rr, at: Math.floor(Date.now() / 1000) }]);
  set({ analyses: state.analyses.map(x => (x.id === s.id ? { ...x, ...patch } : x)) });
  return `Version ${version} saved. ${what}`;
}

/** The versions and comments of one saved analysis. */
export function useHistory(s: Saved | null) {
  const [versions, setVersions] = useState<Version[]>([]), [comments, setComments] = useState<Comment[]>([]), [round, setRound] = useState(0);
  useEffect(() => {
    if (!s) return;
    if (s.replayed) { setVersions([firstVersion(s)]); setComments([]); return; }
    if (!IN_WORKSPACE) {
      setVersions(read<Version & { analysisId: string }>(KEY_V).filter(v => v.analysisId === s.id).sort((x, y) => y.version - x.version));
      setComments(read<Comment & { analysisId: string }>(KEY_C).filter(c => c.analysisId === s.id));
      return;
    }
    const where = [{ column: 'analysis_id', op: '=' as const, value: s.id }];
    tables.listRowsPage(T.versions, { where, orderBy: 'version desc', limit: 50 }).then(p => setVersions(p.rows.map(r => ({
      id: String(r.id), version: Number(r.version), whatChanged: String(r.what_changed ?? ''), entryLo: Number(r.entry_lo), entryHi: Number(r.entry_hi),
      stop: Number(r.stop), target: Number(r.target), rr: Number(r.rr), at: secs(r.created_at) })))).catch(fail);
    tables.listRowsPage(T.comments, { where, orderBy: 'id', limit: 200 }).then(p => setComments(p.rows.map(r => ({
      id: String(r.id), author: String(r.author ?? 'You'), text: String(r.text ?? ''), at: secs(r.created_at) })))).catch(fail);
  }, [s?.id, s?.version, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const comment = async (text: string) => {
    if (!s || !text.trim()) return;
    if (IN_WORKSPACE) { try { await tables.insertRow(T.comments, { analysis_id: s.id, author: 'You', text: text.trim(), created_at: new Date().toISOString() }); } catch (e) { fail(e); } }
    else keep(KEY_C, [...read(KEY_C), { analysisId: s.id, id: crypto.randomUUID(), author: 'You', text: text.trim(), at: Math.floor(Date.now() / 1000) }]);
    setRound(r => r + 1);
  };
  return { versions, comments, comment };
}

export const saveMany = (list: Saved[]) => set({ replays: [...state.replays, ...list] });
export const clearReplayed = () => set({ replays: [] });
export async function removeAnalysis(id: string) {
  if (state.replays.some(x => x.id === id)) return set({ replays: state.replays.filter(x => x.id !== id) });
  if (IN_WORKSPACE) { try { await tables.deleteRow(T.analyses, Number(id)); } catch (e) { return fail(e); } }
  set({ analyses: state.analyses.filter(x => x.id !== id) });
}
/** Keeps the table's status in step with what the candles did to the plan. */
export function recordOutcome(s: Saved, o: Outcome) {
  if (s.replayed || s.status === o.status) return;
  set({ analyses: state.analyses.map(x => (x.id === s.id ? { ...x, status: o.status } : x)) });
  if (!IN_WORKSPACE) return;
  const closed = o.status === 'target' || o.status === 'stop' || o.status === 'expired';
  void tables.updateRow(T.analyses, Number(s.id), { status: o.status, result_r: closed ? o.r : null, closed_at: closed && o.at ? iso(o.at) : null, updated_at: new Date().toISOString() }).catch(fail);
}

export async function addAlert(a: Omit<Alert, 'id' | 'createdAt' | 'on'>) {
  if (state.alerts.some(x => x.symbol === a.symbol && x.dir === a.dir && x.level === a.level && x.on)) return;
  let alert: Alert = { ...a, id: crypto.randomUUID(), createdAt: Math.floor(Date.now() / 1000), on: true };
  if (IN_WORKSPACE) {
    try { alert = { ...alertFromRow(await tables.insertRow(T.alerts, { user: ME, symbol: a.symbol, direction: a.dir, level: a.level, label: a.label, source_analysis_id: a.analysisId ?? '', active: true })), source: a.source }; }
    catch (e) { return fail(e); }
  }
  set({ alerts: [alert, ...state.alerts] });
}
export function updateAlert(id: string, patch: Partial<Alert>) {
  set({ alerts: state.alerts.map(x => (x.id === id ? { ...x, ...patch } : x)) });
  if (!IN_WORKSPACE) return;
  const row: Record<string, unknown> = {};
  if (patch.on !== undefined) row.active = patch.on;
  if (patch.firedAt) row.fired_at = iso(patch.firedAt);
  void tables.updateRow(T.alerts, Number(id), row).catch(fail);
}
export async function removeAlert(id: string) {
  if (IN_WORKSPACE) { try { await tables.deleteRow(T.alerts, Number(id)); } catch (e) { return fail(e); } }
  set({ alerts: state.alerts.filter(x => x.id !== id) });
}

// What the candles after the save did to the plan: entered the zone, then stop or target first.
export function outcome(s: Saved, after: Candle[]): Outcome {
  const short = s.side === 'short', mid = (s.entryLo + s.entryHi) / 2, risk = Math.abs(s.stop - mid);
  let entered: number | undefined;
  for (let i = 0; i < after.length; i++) {
    const x = after[i];
    if (entered === undefined) {
      if (x.h >= s.entryLo && x.l <= s.entryHi) entered = x.t;
      else if (i >= 30) return { status: 'expired', r: null, at: x.t };
      else continue;
    }
    const hitStop = short ? x.h >= s.stop : x.l <= s.stop, hitTarget = short ? x.l <= s.target : x.h >= s.target;
    if (hitStop) return { status: 'stop', r: -1, at: x.t, enteredAt: entered };
    if (hitTarget) return { status: 'target', r: +(Math.abs(s.target - mid) / risk).toFixed(1), at: x.t, enteredAt: entered };
  }
  if (entered === undefined) return { status: 'waiting', r: null };
  const last = after.at(-1)!.c;
  return { status: 'triggered', r: +(((short ? mid - last : last - mid) / risk)).toFixed(1), enteredAt: entered };
}
export const candlesAfter = (s: Saved, all: Candle[]) => all.filter(x => x.t > s.savedAt && x.t <= s.savedAt + 400 * tfSeconds[s.timeframe]);
