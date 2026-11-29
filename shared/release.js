/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.11.29-light.1",
  label: "GUI 3.17.7 · LIGHT",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Lighter updates: when TuneBox's software parts are unchanged they are reused instead of reinstalled, so an update writes far less to the card and causes much less load. Includes everything from 3.17.6: clean Now Playing, skin previews, six settings tiles, GPU on, search filters and calmer notifications.",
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
