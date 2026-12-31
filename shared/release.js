/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.31-likes.12",
  label: "GUI 3.30.10 · LIKES",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "System update. Power off and restart always work now: in standby, with Bluetooth or Spotify on, without Music Assistant and when power setup is blocked. Standby and Bluetooth can no longer block each other, and a TuneBox stuck that way repairs itself at start. A cleanly failed automatic 20 V request is retried once at the next start. When Music Assistant drops, TuneBox says why and reconnects its own player once."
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
