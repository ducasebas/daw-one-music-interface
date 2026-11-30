/**
 * 3.18: the Telemetry widget, a wider tile with readings the owner chooses (up to four). Every value comes from a real
 * reading; unknown values say so. `levels` is drawn live by the widget (audio analysis), the rest come from the snapshot.
 */
import {powerIsFresh} from './power-status.js';
export const telemetryMetrics = ['levels','power','contract','cpu','cpuTemp','caseTemp','memory'];
export const telemetryLimit = 4;
export const telemetryDefaults = ['levels','power','cpu','caseTemp'];
export const telemetryNames = Object.freeze({levels:'Audio levels',power:'Power use',contract:'Power contract',cpu:'CPU load',cpuTemp:'CPU temperature',caseTemp:'Case temperature',memory:'Memory'});
export function telemetrySelection(value) {
  if (!Array.isArray(value)) return [...telemetryDefaults];
  const seen = new Set();
  return value.filter((id) => telemetryMetrics.includes(id) && !seen.has(id) && seen.add(id)).slice(0, telemetryLimit);
}
const fixed = (v, d) => (Number.isFinite(v) ? v.toFixed(d) : null);
/** One reading: {id, label, value|null, live?}. `now` decides whether the power reading is still fresh. */
export function telemetryReading(id, snapshot = {}, {now = Date.now(), offline = false} = {}) {
  const label = telemetryNames[id];
  if (!label) return null;
  if (id === 'levels') return {id, label, live: true, value: null};
  if (offline) return {id, label, value: null};
  const host = snapshot.hostTelemetry || {}, power = host.power;
  switch (id) {
    case 'power': { const w = powerIsFresh(power, now) ? power.watts : null; return {id, label, value: fixed(w, 1) && `${fixed(w, 1)} W`}; }
    case 'contract': { const w = powerIsFresh(power, now) ? power.contractWatts : null; return {id, label, value: Number.isFinite(w) ? `${Math.round(w)} W` : null}; }
    case 'cpu': { const v = host.cpu?.usagePercent; return {id, label, value: Number.isFinite(v) ? `${Math.round(v)}%` : null}; }
    case 'cpuTemp': { const v = host.cpu?.temperatureC; return {id, label, value: fixed(v, 1) && `${fixed(v, 1)} °C`}; }
    case 'caseTemp': { const t = snapshot.hardwareTelemetry?.temperature; return {id, label, value: t?.status === 'ok' && Number.isFinite(t.value) ? `${t.value.toFixed(1)} °C` : null}; }
    case 'memory': { const m = host.memory; return {id, label, value: m?.totalBytes && Number.isFinite(m.usedBytes) ? `${Math.round(100 * m.usedBytes / m.totalBytes)}%` : null}; }
    default: return null;
  }
}
export function telemetryReadings(ids, snapshot, context) { return telemetrySelection(ids).map((id) => telemetryReading(id, snapshot, context)).filter(Boolean); }
