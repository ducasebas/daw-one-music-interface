/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.07-recovery.3",
  label: "GUI 3.28.4 · RECOVERY",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Skipping no longer jumps back to the previous record. Footer buttons glide between the full and compact layout. Now Playing is cleaner, with the source and radio on one quiet line. New Light bars visualizer, much lighter than the spectrum. Spotify setup on the phone is three short steps."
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
