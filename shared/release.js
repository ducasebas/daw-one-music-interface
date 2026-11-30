/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.11.30-motion.2",
  label: "GUI 3.19.1 · MOTION",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Volume and mute on TuneBox now control this box also while a group such as a sync group is selected, even when another member has no volume control. Group levels stay in Rooms. Includes everything from 3.19.0: Spotify sharing, animations, gentle installs and the amplifier restore.",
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
