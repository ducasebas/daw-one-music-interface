/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.31-likes.11",
  label: "GUI 3.30.9 · LIKES",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Find ticks: on Settings → Sound (or More on an owner phone) TuneBox measures while music plays and you tap at every tick; afterwards it says what happened at those moments: the sound output, the amplifier, the processor, the power or Wi-Fi. It only measures and changes nothing."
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
