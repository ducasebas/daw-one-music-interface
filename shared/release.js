/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.02-ready.1",
  label: "GUI 3.27.0 · READY",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "A clear preparation before installing, restarting or shutting down: pause local audio, save your place and wait for the display to dim. Volume stays with the room you chose. Clear loading feedback, a header that follows queue and room changes, and optional Continue listening after a restart. Keeps the calm installer and the latest Bluetooth and volume improvements.",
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
