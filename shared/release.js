/** Bump this release ID for every user-visible release; it is compiled into the UI. */
export const release = Object.freeze({
  id: "2026.11.30-motion.1",
  label: "GUI 3.19.0 · MOTION",
  /** Shown on TuneBox when this update is offered. Keep it short and user-facing. */
  notes: "Share the song that is playing, or your own playlist, as a Spotify QR code with your own message. Screens now move with short animations, most of all when Now Playing returns from rest; switch them off under Display. Volume and mute always control this box, also in a group. The radio button stays lit while song radio plays, and the visualizer switch is a clean icon. After a restart the amplifier always returns from a local pause. Includes everything from 3.18.0.",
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
