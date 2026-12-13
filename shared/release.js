/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.13-settings.2",
  label: "GUI 3.29.1 · SETTINGS",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "When TuneBox controls a playing room without playing along, Now Playing and Rooms now offer Play along: after one confirmation TuneBox joins that room and plays with it. Text, header and player bar are one step larger, the settings topics sit on one tidy line, and Settings opens without the player bar (the pull brings it back)."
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
