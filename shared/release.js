/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.07-recovery.6",
  label: "GUI 3.28.7 · RECOVERY",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Visual effects: a light show on Now Playing in a style that fits the genre, on the beat when the audio measurement is on. An i in the footer shows what is playing and how. Settings have sub-pages and a fold-out menu, the volume pop-up is see-through, and footer and menu bar respond to taps and drags. Crossfade now works with the current Music Assistant."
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
