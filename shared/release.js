/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.11.28-safe-tools.1",
  label: "GUI 3.17.3 · SAFE TOOLS",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Updates survive a power cut: everything is written to the card before an update counts as done. The updater checks TuneBox's files at startup and every 15 minutes; files left empty by a power cut are rebuilt, or the previous version starts. Installs through the light updater refresh, without full system maintenance. Includes the 20 V PD upgrade fix.",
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
