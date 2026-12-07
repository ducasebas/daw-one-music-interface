/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
<<<<<<< HEAD
  id: "2026.12.03-local.2",
  label: "GUI 3.27.2 · LOCAL",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Updates start again from a bright screen: TuneBox now waits for the display to finish dimming before it installs.",
=======
  id: "2026.12.06-recovery.1",
  label: "GUI 3.28.2 · RECOVERY",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Power recovery works without Music Assistant when local silence is verified. Ordinary tone changes preserve amplifier gain. The screen stays dim through update preparation and display restarts. Mute fades to a configurable level, 2% by default; adjusting volume unmutes only TuneBox. Old failures no longer replace live installation progress."
>>>>>>> origin/main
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
