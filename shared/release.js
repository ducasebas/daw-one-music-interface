/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.01-radio.1",
  label: "GUI 3.21.0 · RADIO",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Stability: the live audio measurement is switched off for now, after a reset during playback; the visualizer is hidden meanwhile. Track radio is now a mode: one tap keeps the current song playing and fills the queue with similar songs, the switch lights up and Now Playing shows which song it started from. The back of the cover tells the story of well-known albums from Wikipedia.",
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
