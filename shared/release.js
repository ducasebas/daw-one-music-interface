/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.11.29-restart-fix.1",
  label: "GUI 3.17.5 · RESTART FIX",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Fixes the update step that stopped with “Update incomplete” (Invalid restart candidate) when system components were updated. The updater now only asks for a restart when its tools really changed, and that step can no longer abandon an install. Includes visible button feedback, durable updates and the 20 V PD upgrade fix.",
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
