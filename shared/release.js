/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.04-footer.1",
  label: "GUI 3.27.4 · FOOTER",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Readable footer feedback: the extra Volume label is gone. Adjusting, muted and unavailable states use larger, clearer text above the volume controls. Larger percentage signs, player messages and the return-to-music summary. The wide slider and independent local volume are retained.",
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
