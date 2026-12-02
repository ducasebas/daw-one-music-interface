/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.02-radio.6",
  label: "GUI 3.24.0 · RADIO",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Updates now install in calm steps: a lower processor speed during the whole install, a short pause after each heavy step, and unpacking at the lowest priority, so the power supply is never asked for a sudden peak. Includes 3.23.0: a calm screen after a cold start and animated queue additions.",
});
/** "GUI 3.10.0 · POLISH" → "Polish · GUI 3.10.0": the update name first, then the version. */
export function releaseTitle(value = release) {
  const label = String(value?.label || "").trim();
  const match = /^(GUI\s+[\d.]+)\s*·\s*(.+)$/u.exec(label);
  if (!match) return label;
  const name = match[2].trim().toLocaleLowerCase("en").replace(/(^|\s)\p{L}/gu, (c) => c.toLocaleUpperCase("en"));
  return `${name} · ${match[1]}`;
}
export function buildAlignment(frontend, backend, offline = false) {
  if (offline) return "offline";
  if (!backend?.id) return "unknown";
  return frontend.id === backend.id ? "matched" : "mismatch";
}
