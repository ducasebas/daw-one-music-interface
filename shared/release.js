/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2027.01.02-likes.14",
  label: "GUI 3.30.12 · LIKES",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Smoother typing and unlocking: the keyboard and PIN pad react right away and pop-ups no longer blur the screen behind them on TuneBox. The heart on Now Playing is a full button next to video, visualizer and share, and fills when the song is saved. When you control a room TuneBox is not part of, Play along opens by itself as a clear question; at start-up, Music is already playing does too."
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
