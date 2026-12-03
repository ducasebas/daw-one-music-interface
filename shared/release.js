/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.12.03-local.1",
  label: "GUI 3.27.1 · LOCAL",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Volume and mute always control the amplifier in this TuneBox, independently of Music Assistant, the selected room or a busy setup task. One-time quiet setup fixes the Music Assistant input level; music and multiroom stay available through Music Assistant. Other players keep their volume. Requires a device-service refresh and starts local volume at 0 after setup.",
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
