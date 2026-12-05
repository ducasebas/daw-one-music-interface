/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.05-sources.1",
  label: "GUI 3.28.0 · SOURCES",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Standalone source setup: Spotify Connect, Bluetooth and a local or existing Music Assistant server. Controls follow the selected input; amplifier volume stays local. Phone setup for your own Spotify software and key. This version requires a device-service refresh and restart. New source software is installed only after confirmation."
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
