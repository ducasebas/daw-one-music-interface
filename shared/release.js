/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.03-touch.1",
  label: "GUI 3.27.3 · TOUCH",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Wider volume rail and one-percent buttons: hold minus and plus to mute, or tap the percentage. Scroll larger music pages and return to your position. Large item actions, five recent searches with Clear, and tappable song suggestions. Keeps independent local volume and the calm installer; multiroom audio timing is unchanged.",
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
