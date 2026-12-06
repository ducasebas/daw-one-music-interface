/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.06-sources.1",
  label: "GUI 3.28.1 · SOURCES",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Repairs the system-install check for manual updates while Music Assistant is offline. Local silence and device checks remain required; scheduled updates stay strict. Saves a private diagnostic when a system step fails. Includes SOURCES standalone setup. Older updaters need a one-time tool repair or a connected Music Assistant server for the first upgrade."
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
