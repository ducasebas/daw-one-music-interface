/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.11.29-tidy.1",
  label: "GUI 3.17.6 · TIDY",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "A clean Now Playing by default; the widget look and every skin are chosen from large previews. Larger header, song radio in the footer, settings in six clear tiles, and full search results with filters. The screen uses the GPU again for smoother scrolling. Notifications clear themselves, power warnings appear only below 90 W, and old release copies are removed.",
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
