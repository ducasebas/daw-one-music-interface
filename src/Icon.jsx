import React from "react";
// TuneBox outline icons: one 24-unit grid, rounded caps and shared stroke tokens.
const paths = {
  bluetooth:"M7 7l10 10-5 5V2l5 5L7 17",
  check: "M5 12l4 4L19 6",
  // 3.28.7: playback information in the footer.
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v6M12 7.5h.01",
  shift: "M12 3 3 12h5v8h8v-8h5Z",
  edit: "M4 20h4L19 9l-4-4L4 16ZM13 7l4 4",
  clock: "M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  lock: "M6 10h12v12H6ZM8 10V6a4 4 0 0 1 8 0v4M12 15v3",
  language: "M2 4h12M8 2v2M4 7q2 7 9 10M12 4q0 9-9 13M14 22l4-11 4 11M16 18h4",
  power: "M12 2v10M6 5a9 9 0 1 0 12 0",
  temperature: "M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0ZM12 8v9M10 19h4",
  // 3.18: device temperatures, so they no longer look like an outdoor reading.
  "case-temp": "M2 5h20v14H2ZM11 8a1 1 0 0 1 2 0v5.3a2 2 0 1 1-2 0ZM12 10v4.5M16 9h3M16 12h3",
  chip: "M7 7h10v10H7ZM10 10h4v4h-4ZM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4",
  storage: "M7 2h8l4 4v16H7ZM10 5v3M13 5v3M16 7v1",
  sun: "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2",
  bell: "M5 17h14l-2-3V9a5 5 0 0 0-10 0v5ZM10 21h4",
  moon: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10Z",
  status: "M9 3h6v3H9ZM7 5H4v16h16V5h-3M7 13h3l2-4 2 8 2-4h2",
  update: "M20 9a8 8 0 1 0 0 7M20 3v6h-6",
  alert: "M12 3 2 21h20ZM12 9v5M12 18h.01",
  mail: "M3 5h18v14H3ZM3 5l9 8 9-8",
  tutorial: "M4 4h7l1 2 1-2h7v16h-7l-1 2-1-2H4ZM12 6v14",
  // 3.26: help, for instructions behind a question mark.
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01",
  sunset: "M3 18h18M1 22h22M7 18a5 5 0 0 1 10 0M12 3v7M9 7l3 3 3-3M3 12l2 2M19 14l2-2",

  wifi: "M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.01",
  "wifi-off":
    "M2 2l20 20M7 5a16 16 0 0 1 15 3M2 8l2-1M5 12a11 11 0 0 1 4-2M15 11l4 1M8.5 16a5 5 0 0 1 7 0M12 20h.01",
  network:
    "M8 8l8 8M8 16l8-8M8 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0M22 19a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  discover: "M12 3l2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6Z",
  library: "M4 4v16M9 4v16M14 4v16M18 5l3 14",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  queue: "M4 6h16M4 12h12M4 18h8",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  rooms: "M3 3h18v18H3ZM13 21V10h8M3 12h10M7 7h2M17 15v2",
  playing: "M4 10v4M8 6v12M12 3v18M16 6v12M20 10v4",
  visualizer: "M3 10v4M7 5v14M11 2v20M15 6v12M19 9v6M23 11v2",
  settings:
    "M9.5 3h5l.6 2.4 2 .9 2.1-1.2 2.5 4.3-1.8 1.7v2l1.8 1.7-2.5 4.3-2.1-1.2-2 .9-.6 2.2h-5l-.6-2.2-2-.9-2.1 1.2-2.5-4.3 1.8-1.7v-2L2.3 9.4l2.5-4.3 2.1 1.2 2-.9ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  heart:
    "M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
  film: "M3 4h18v16H3ZM7 4v16M17 4v16M3 8h4M3 16h4M17 8h4M17 16h4",
  play: "M7.7 4 20 12 7.7 20Z",
  pause:
    "M7.5 4h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z M14.5 4h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z",
  previous: "M5 5h2v14H5Z M18 5v14L8 12Z",
  next: "M17 5h2v14h-2Z M6 5l10 7L6 19Z",
  volume: "M3 9h4l5-5v16l-5-5H3ZM16 8q5 4 0 8M19 5q8 7 0 14",
  "volume-down": "M2 9h4l5-5v16l-5-5H2ZM15 12h7",
  "volume-up": "M2 9h4l5-5v16l-5-5H2ZM15 12h7M18.5 8.5v7",
  mute: "M3 9h4l5-5v16l-5-5H3ZM17 9l5 6M22 9l-5 6",
  infinity: "M7.5 8C5 8 3 9.8 3 12s2 4 4.5 4c3.5 0 5.5-8 9-8 2.5 0 4.5 1.8 4.5 4s-2 4-4.5 4c-3.5 0-5.5-8-9-8Z",
  back: "M15 4l-8 8 8 8",
  chevron: "M5 9l7 7 7-7",
  up: "M5 15l7-7 7 7",
  grip: "M4 8h16M4 12h16M4 16h16",
  undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3",
  shuffle: "M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3",
  close: "M6 6l12 12M18 6L6 18",
  expand: "M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6",
  backspace: "M9 5h12v14H9L2 12ZM12 9l6 6M18 9l-6 6",
  radio:
    "M3 8h18v13H3ZM4 8l15-6M6 12h5M6 16h5M18 15a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  speaker:
    "M6 2h12v20H6ZM15 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0M13 6a1 1 0 1 1-2 0 1 1 0 0 1 2 0",
  phone: "M7 2h10v20H7ZM11 18h2",
  hardware: "M13 2 4 14h7l-1 8 9-12h-7Z",
  // 3.21: track radio, a song sending out waves.
  "track-radio": "M12 13.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM8.2 15.3a5.3 5.3 0 0 1 0-7.6M15.8 7.7a5.3 5.3 0 0 1 0 7.6M5.3 18.2a9.3 9.3 0 0 1 0-13.4M18.7 4.8a9.3 9.3 0 0 1 0 13.4M12 13.5V21",
  share: "M18 8a3 3 0 1 0-3-3M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM15 5a3 3 0 1 0 3 3M8.6 10.5l6.8-4M8.6 13.5l6.8 4",
};
export function Icon({ name, size = 20, className='' }) {
  return (
    <svg
      className={"tb-icon "+className}
      data-icon={name}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="var(--icon-stroke,1.6)"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={paths[name] || "M4 4h16v16H4ZM8 8l8 8M16 8l-8 8"}
        fill={
          ["play", "pause", "previous", "next"].includes(name)
            ? "currentColor"
            : "none"
        }
        strokeWidth={
          ["play", "pause", "previous", "next"].includes(name) ? 0 : undefined
        }
      />
    </svg>
  );
}
