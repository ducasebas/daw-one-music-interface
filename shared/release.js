/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.11.29-calm.1",
  label: "GUI 3.17.8 · CALM",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Gentler updates: the processor runs slower while an update does its heavy work and the screen restarts, so the power supply sees smaller peaks. Unchanged software parts are reused instead of reinstalled. Includes everything from 3.17.6 and 3.17.7.",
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
