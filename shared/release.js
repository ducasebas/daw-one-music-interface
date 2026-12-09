/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.09-recovery.10",
  label: "GUI 3.28.11 · RECOVERY",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "When you control a group TuneBox is not part of, Now Playing and Rooms say that TuneBox is not playing along, and why. Unlocking Settings has a new animated lock with PIN dots. The install timer keeps counting every second, also while services restart."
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
