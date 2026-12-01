/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.01-one.1",
  label: "GUI 3.20.0 · ONE",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Tap the cover on Now Playing to turn it over: album and artist facts on the back. The search keyboard lies over the blurred cover in your skin's colours, the video switch is an icon like its neighbours, animations stand out a little more, and song radio stays lit until the queue is replaced.",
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
