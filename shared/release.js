/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.11.30-insight.2",
  label: "GUI 3.18.1 · INSIGHT",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "After a restart, TuneBox now always brings its amplifier back from a local pause, so the sound no longer stays muted without a Resume button. TuneBox also tells you after an unexpected restart, with the likely reason. Sensors show your SD card and how full it is. Every rest view can show what is playing. A new wide Telemetry widget shows the readings you choose, such as audio levels, power use and CPU or case temperature, and device temperatures get their own icons. Includes all 3.17.6–3.17.8 improvements.",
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
