/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.12-settings.1",
  label: "GUI 3.29.0 · SETTINGS",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Settings sliders leave vertical swipes to scrolling. Sound, equalizer, speakers, room measurement, visualizer and sync have their own pages. Microphone calibration is included in guided room setup. Clearer playback, display and connection pages keep navigation and Save in fixed places."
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
