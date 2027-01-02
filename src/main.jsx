import {calibratedPresentation} from '../shared/presentation-timing.js';
import {localVolumeLimit} from './volume-limit.js';
import {bindPlaybackEvent,playbackResponseMatches} from '../shared/control-target.js';
import {ApplianceHandoff} from './ApplianceHandoff.jsx';
import {setLanguage} from '../shared/i18n.js';
import {PhoneSetup} from './NetworkWizard.jsx';
import {tr} from "../shared/i18n.js";
import "./audio-analysis.css";
import "./device-settings.css";
import {DeviceUpdatesProvider,useDeviceUpdates} from "./DeviceUpdates.jsx";
import {
  deviceProfile,
  profileSettings,
  profileTheme,
} from "../shared/profile.js";
import { BuildBadge } from "./BuildBadge.jsx";
import React, { useState, useEffect } from "react";
/** What makes a live update urgent: the mode, the play state, the queue position and length, and the current item. */
export function snapshotKey(value){const p=value?.playback||{};let item=null;try{item=JSON.stringify(p.queue?.[p.index]??null);}catch{}
  return JSON.stringify([value?.mode,value?.onboardingRequired,p.playing,p.index,p.queue?.length,item,value?.navigation]);}
/** A seek is urgent too: the position differs more than 1.5 s from where the previous update said it would be. */
export function positionJumped(before,after){const a=before?.playback,b=after?.playback;if(!a||!b||!Number.isFinite(a.position)||!Number.isFinite(b.position))return false;
  const elapsed=a.playing&&Number.isFinite(a.observedAt)&&Number.isFinite(b.observedAt)?(b.observedAt-a.observedAt)/1000:0;return Math.abs(b.position-(a.position+elapsed))>1.5;}
import {useLanguage} from './LanguageSettings.jsx';
import { createRoot } from "react-dom/client";
import { initialDevice, transition } from "../shared/device.js";
import { initialPlayback, positionAt } from "../shared/playback.js";
import { settings as normalize } from "../shared/settings.js";
import { endSync } from "../shared/video.js";
import {
  normalizeThemePreferences,
  resolveTheme,
  themeVariables,
} from "../shared/themes.js";
import {SettingsPages,TestWorkbench,FirstStartWizard} from './DeferredPanels.jsx';
import { ReferenceAside } from "./ReferenceAside.jsx";
import { StartupScreen } from "./StartupScreen.jsx";
import { DisplayViewport } from "./DisplayViewport.jsx";
import { displayMode, panelProfile } from "../shared/display.js";
import { VolumeControl } from "./VolumeControl.jsx";
import {controlVolumeLimit} from '../shared/volume.js';
import {connectState} from './state-connection.js';
import {createSnapshotFilter} from './snapshot-filter.js';
import "../design/brand-tokens.css";
import "./style.css";
import { MusicShell } from "./MusicShell.jsx";
import "./music-shell.css";
import "./wall.css";
import "./settings-hub.css";
import "./appliance-layout.css";
import "./sync.css";
import "./polish.css";
import "./flow.css";
import "./typography.css";
import "./sheets.css";
import "./search.css";
import "./press-feedback.css";
import "./scroll-calm.css";
import "./skins.css";
import "./release-3-18.css";
import "./motion.css";
import "./release-3-20.css";
import "./release-3-26.css";
import "./touch-browse.css";
import "./footer-readability.css";
import "./volume-popup.css";
import "./autohide.css";
import "./polish-3-28-7.css";
import "./keyboard.css";
import "./polish-3-28-9.css";
import "./settings-pages.css";
import { installScrollCalm } from "./scroll-calm.js";
import { installPressFeedback } from "./press-feedback.js";
function load() {
  try {
    return normalize(JSON.parse(localStorage.getItem("daw-settings") || "{}"));
  } catch {
    return normalize();
  }
}
const time = (n) =>
  Number.isFinite(n)
    ? `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, "0")}`
    : "—";
function loadThemes() {
  try {
    return normalizeThemePreferences(
      JSON.parse(localStorage.getItem("daw-themes") || "null"),
    );
  } catch {
    return normalizeThemePreferences();
  }
}
function App() {
  useLanguage();
  const deviceUpdates=useDeviceUpdates();
  const [setupDismissed,setSetupDismissed]=useState(false);
  const [firstSnapshot,setFirstSnapshot]=useState(false);
  useEffect(()=>{if(firstSnapshot&&new URLSearchParams(location.search).get('display')==='dsi-production')fetch('/api/activity',{method:'POST'}).catch(()=>{});},[firstSnapshot]);
  const [snapshot, setSnapshot] = useState({
      device: transition(initialDevice(), { type: "boot-complete" }),
      playback: initialPlayback(),
      mode: "simulation",
    }),
    [storedPrefs, setPrefs] = useState(load),
    [themePreferences, setThemePreferences] = useState(loadThemes),
    [page, setPage] = useState("playing"),
    [startupPreview, setStartupPreview] = useState(0),
    [lab, setLab] = useState(
      !displayMode(location.search) &&
        !["screen", "product"].some(
          (key) => new URLSearchParams(location.search).get(key) === "1",
        ),
    ),
    [offline, setOffline] = useState(false),
    [clock, setClock] = useState(Date.now()),
    [notice, setNotice] = useState(""),
    [videoAvailable, setVideoAvailable] = useState(true),
    [matched, setMatched] = useState(true),
    [scenario, setScenario] = useState("Cold boot");
  const profile = deviceProfile(location.search,storedPrefs,snapshot.hostTelemetry?.hardware?.model);
  const prefs = calibratedPresentation(profileSettings(storedPrefs, profile),snapshot.sync?.active);
  useEffect(()=>{if(panelProfile(location.search)!=='wall-16-10')return;const value=snapshot.preferences;if(!value||value.revision===0)return;setPrefs(normalize(value.prefs));setThemePreferences(normalizeThemePreferences(value.themePreferences));setLanguage(value.language);},[snapshot.preferences?.revision]);
  useEffect(() => {
    try {
      localStorage.setItem("daw-settings", JSON.stringify(storedPrefs));
    } catch {
      setNotice("Settings storage unavailable");
    }
  }, [storedPrefs]);
  useEffect(() => {
    try {
      localStorage.setItem("daw-themes", JSON.stringify(themePreferences));
    } catch {
      setNotice("Theme storage unavailable; changes apply for this session");
    }
  }, [themePreferences]);
  useEffect(() => {
    // 3.29.5 (owner: "de header en footer bedienen moet prioriteit krijgen"): live state updates re-render the whole
    // shell, so they run as an interruptible transition and a touch on the bars is handled first.
    // A change of track, play state, queue or mode stays urgent so everything that follows the track (video, artwork)
    // switches at once; only routine updates (progress, meters, status) wait behind a touch.
    let shown='',previous=null;const changed=createSnapshotFilter();
    return connectState({onSnapshot:value=>{if(!changed(value))return;const key=snapshotKey(value),apply=()=>{setSnapshot(value);setFirstSnapshot(true);};
      const routine=key===shown&&!positionJumped(previous,value);shown=key;previous=value;
      if(routine)React.startTransition(apply);else apply();},onOffline:setOffline});
  }, []);
  useEffect(() => {
    let lastSent = -Infinity;
    let trailing;
    const report = () => {
      lastSent = performance.now();
      fetch("/api/activity", { method: "POST" }).catch(() => {});
    };
    // Screen rest started by a tap: the rest of that same gesture must not report activity afterwards,
    // or a delayed report wakes the display about a second later (owner, 22 November 2026).
    let quietUntil = 0;
    const rest = () => { clearTimeout(trailing); quietUntil = performance.now() + 1500; };
    window.addEventListener("tunebox-screen-rest", rest);
    const activity = (event) => {
      if (event.type === "pointermove" && !event.buttons) return;
      if (!event.isTrusted) return;
      if (performance.now() < quietUntil) return;
      clearTimeout(trailing);
      if (performance.now() - lastSent >= 2000) report();
      else trailing = setTimeout(report, 2000);
    };
    const events = [
      "pointerdown",
      "pointermove",
      "keydown",
      "input",
      "wheel",
      "touchmove",
    ];
    events.forEach((type) =>
      document.addEventListener(type, activity, { passive: true }),
    );
    return () => {
      clearTimeout(trailing);
      window.removeEventListener("tunebox-screen-rest", rest);
      events.forEach((type) => document.removeEventListener(type, activity));
    };
  }, []);
  useEffect(() => {
    // GUI 2 keeps its progress clock inside the seek control. Only theme schedules
    // need an app-wide clock; legacy/test-bench presentation retains its cadence.
    const gui2=new URLSearchParams(location.search).get('gui')==='2'&&!lab;
    const id = setInterval(() => setClock(Date.now()), gui2?30000:snapshot.device.displayAwake === false ? 30000 : profile.clockMs);
    return () => clearInterval(id);
  }, [snapshot.device.displayAwake,lab]);
  async function send(e) {
    const event=bindPlaybackEvent(e,snapshot);
    if (offline) {
      setNotice("Offline preview · command not sent");
      return false;
    }
    try {
      const r = await fetch("/api/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
        signal: AbortSignal.timeout(20000),
      });
      const data = await r.json();
      if (!r.ok) {
        setNotice(data.error || "Command rejected");
        return false;
      }
      setSnapshot(current=>playbackResponseMatches(event,current)?data:current);
      setNotice("");
      return true;
    } catch {
      setOffline(true);
      setNotice("Connection lost · settings remain available");
      return false;
    }
  }
  async function run(name) {
    try {
      const r = await fetch("/api/scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: typeof name === "string" ? name : scenario,
        }),
      });
      if (!r.ok) throw Error();
      setSnapshot(await r.json());
    } catch {
      setNotice("Scenario unavailable while backend is offline");
    }
  }
  const { device, playback } = snapshot,
    track = playback.queue[playback.index],
    position = positionAt(playback, clock),
    video = endSync({
      audioPosition: position,
      audioDuration: track.duration,
      videoDuration: 360,
      correction: prefs.correction,
      intro: 10,
      matched,
      available: videoAvailable,
      playing: playback.playing,
    }),
    update = (key, value) => setPrefs((p) => normalize({ ...p, [key]: value }));
  // The interface font applies to the whole page, so dialogs, the keyboard and full-screen
  // overlays in the top layer use it too.
  useEffect(()=>{document.documentElement.dataset.font=prefs.font||'inter';},[prefs.font]);
  const liveMusic = snapshot.mode === "music-assistant";
  const writable =
    !offline &&
    (!liveMusic ||
      (snapshot.musicAssistant?.controlEnabled && playback.connected));
  const localLevel=snapshot.outputVolume?.supported?snapshot.outputVolume:null;
  const playerVolume = localLevel?localLevel.value:liveMusic
    ? playback.volume
    : (snapshot.audio?.volume ?? prefs.volume);
  const volumeEnabled =
    (!offline&&!!localLevel||writable) &&
    (!liveMusic ||
      ((localLevel||playback.capabilities?.includes("volume_set")) &&
        Number.isFinite(playerVolume)));
  const theme = profileTheme(
    resolveTheme(
      themePreferences,
      { device, playback, offline },
      new Date(clock),
    ),
    profile,
  );
  const mode = displayMode(location.search);
  const embedded = mode !== null;
  const layout =
    theme.id === "draft" || theme.id.startsWith("custom-")
      ? "reference-dark"
      : theme.id;
  const videoActive = layout === "cinematic" || prefs.artwork === "video";
  const openLab = () => {
    setLab(true);
    history.replaceState(null, "", "?lab=1");
  };
  const simulatorProps = {
    snapshot,
    scenario,
    setScenario,
    run,
    send,
    videoAvailable,
    setVideoAvailable,
    matched,
    setMatched,
  };
  const gui2 = new URLSearchParams(location.search).get("gui") === "2";
  const product = gui2 ? (
    <MusicShell
      snapshot={snapshot}
      offline={offline}
      send={send}
      prefs={prefs}
      update={update}
      theme={theme}
      themePreferences={themePreferences}
      setThemePreferences={setThemePreferences}
      setSnapshot={setSnapshot}
      notice={notice}
      startupPreview={startupPreview}
      onReplayStartup={()=>setStartupPreview(v=>v+1)}
    />
  ) : (
    <main
      className="reference-product"
      data-layout={layout}
      data-daw-theme={layout === "warm-bronze" ? "bronze-vu" : layout}
      data-diagnostics={theme.diagnostics}
      data-theme={theme.id}
      data-meter={theme.tokens.meter}
      style={{
        ...themeVariables(theme),
        "--brightness": prefs.brightness / 100,
      }}
    >
      <StartupScreen
        mode={device.mode}
        offline={offline}
        preview={startupPreview}
        staticOnly={profile.lowPower}
        boot={snapshot.boot}
      />
      <header>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPage("playing");
          }}
        >{tr("DAW ")}<b>{tr("ONE")}</b>
          <span>{tr("INTELLIGENT STREAMING AMPLIFIER")}</span>
        </a>
        <a
          href="?gui=2&product=1"
          style={{ color: "var(--accent)", fontSize: 11 }}
        >{tr("Probeer GUI 2.0 ↗")}</a>
        <div className="status">
          <i className={offline ? "amber" : ""} />
          {tr(offline
            ? "OFFLINE PREVIEW"
            : liveMusic
              ? "LIVE MUSIC · MOCK HARDWARE"
              : "SIMULATED SYSTEM")}
          <span className="divider" /> {tr(device.mode.toUpperCase())}
        </div>
        <button
          className="power"
          aria-label={tr("Standby")}
          disabled={liveMusic}
          onClick={() => send({ type: "standby" })}
        >
          ⏻
        </button>
      </header>
      <div className="shell">
        <nav aria-label={tr("Main navigation")}>
          {[
            ["playing", "◉", "Now playing"],
            ["queue", "≋", "Queue"],
            ["settings", "⚙", "Settings"],
            ...(!embedded && !lab ? [["lab", "⌘", "Test bench"]] : []),
          ].map(([id, icon, label]) => (
            <button
              key={id}
              aria-label={tr(label)}
              aria-current={page === id ? "page" : undefined}
              className={page === id ? "selected" : ""}
              onClick={() => (id === "lab" ? openLab() : setPage(id))}
            >
              <span>{tr(icon)}</span>
              <small>{tr(label)}</small>
            </button>
          ))}
        </nav>
        {page === "playing" ? (
          <section className="now" aria-label={tr("Now playing")}>
            <div
              className={`art ${videoActive && video.status === "active" ? "motion" : ""}`}
            >
              <div className="orb" />
              <span className="art-label">
                {tr(videoActive ? "VIDEO ARTWORK · MOCK" : "AMBIENT TRANSMISSIONS")}
              </span>
              {videoActive && (
                <div className="video-info">
                  {tr(video.status)} · {tr(time(video.position))}
                  <small>{tr("End-Sync ")}{tr(video.offset ?? "—")}{tr("s")}</small>
                </div>
              )}
            </div>
            <div className="track">
              <div className="eyebrow">
                {tr(playback.connected
                  ? liveMusic
                    ? "MUSIC ASSISTANT"
                    : "MUSIC LIBRARY"
                  : "SERVER UNAVAILABLE")}{tr(" ")}
                <span>•</span> {tr(liveMusic ? "PLAYER METADATA" : "MOCK LIBRARY")}
              </div>
              <h1>{track.title}</h1>
              <p>
                {track.artist}
                <span className="dot"> · </span>
                <span className="album">{track.album}</span>
              </p>
              <div className="progress">
                <input
                  aria-label={tr("Playback position")}
                  type="range"
                  min="0"
                  max={track.duration ?? 1}
                  disabled={
                    !writable ||
                    !track.duration ||
                    (liveMusic && !["seek","queue_seek"].some((c) => playback.capabilities?.includes(c)))
                  }
                  value={track.duration ? position : 0}
                  onChange={(e) =>
                    send({ type: "seek", position: +e.target.value })
                  }
                />
                <div>
                  <span>{tr(time(position))}</span>
                  <span>{tr(time(track.duration))}</span>
                </div>
              </div>
              <div className="transport">
                <button
                  disabled={!writable}
                  aria-label={tr("Previous track")}
                  onClick={() => send({ type: "previous" })}
                >
                  Ⅰ◀
                </button>
                <button
                  className="play"
                  disabled={!writable}
                  aria-label={tr(playback.playing ? "Pause" : "Play")}
                  onClick={() =>
                    send({ type: playback.playing ? "pause" : "play" })
                  }
                >
                  {tr(playback.playing ? "Ⅱ" : "▶")}
                </button>
                <button
                  disabled={!writable}
                  aria-label={tr("Next track")}
                  onClick={() => send({ type: "next" })}
                >
                  ▶Ⅰ
                </button>
                <button
                  className="art-toggle"
                  onClick={() =>
                    update(
                      "artwork",
                      prefs.artwork === "cover" ? "video" : "cover",
                    )
                  }
                >
                  {tr(prefs.artwork === "cover"
                    ? "◈ Video artwork"
                    : "◈ Cover artwork")}
                </button>
              </div>
            </div>
            <aside className="volume">
              <ReferenceAside
                layout={layout}
                snapshot={snapshot}
                prefs={prefs}
                update={update}
              />
              <div className="eyebrow volume-title">{tr("VOLUME")}</div>
              <VolumeControl
                value={playerVolume}
                muted={
                  localLevel?localLevel.muted:liveMusic ? playback.muted : (snapshot.audio?.muted ?? false)
                }
                live={liveMusic}
                limit={
                  localVolumeLimit(snapshot)
                }
                disabled={!volumeEnabled}
                muteDisabled={
                  !localLevel&&liveMusic && !["volume_mute","volume_mute_soft"].some((c) => playback.capabilities?.includes(c))
                }
                onValue={(value) => {
                  if (liveMusic) send({ type: "volume", value });
                  else {
                    update("volume", value);
                    send({ type: "volume", value });
                  }
                }}
                onMute={() => {
                  if(localLevel)send({type:'mute',value:!localLevel.muted});
                  else if (liveMusic) send({ type: "mute", value: !playback.muted });
                  else send({ type: "mute", value: !snapshot.audio?.muted });
                }}
              />
              <small>{tr("Hardware unverified")}<br />{tr("Amplifier physically disabled")}</small>
            </aside>
          </section>
        ) : (
          <section className="panel paginated-panel">
            <div className="panel-title">
              <div className="eyebrow">{tr("DAW ONE CONTROL")}</div>
              <h1>{tr(page === "settings" ? "Make it yours" : "Up next")}</h1>
            </div>
            {page === "settings" ? (
              <SettingsPages
                offline={offline}
                snapshot={snapshot}
                onSnapshot={setSnapshot}
                prefs={prefs}
                update={update}
                themePreferences={themePreferences}
                theme={theme}
                setThemePreferences={setThemePreferences}
              />
            ) : (
              <div className="queue">
                {playback.queue.map((t, i) => (
                  <article key={t.id}>
                    <span>
                      {tr(i === playback.index
                        ? "◉"
                        : String(i + 1).padStart(2, "0"))}
                    </span>
                    <div>
                      <b>{t.title}</b>
                      <small>{t.artist}</small>
                    </div>
                    <span>{tr(time(t.duration))}</span>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
      <footer>
        <span>
          <i />{tr(" ")}
          {tr(offline
            ? "BACKEND OFFLINE"
            : playback.connected
              ? liveMusic
                ? "MUSIC ASSISTANT CONNECTED"
                : "MOCK SOURCE CONNECTED"
              : "MUSIC SERVER DISCONNECTED")}
        </span>
        <span role="status">
          {tr(notice ||
            (device.faults.length
              ? "FAULT LATCHED · OUTPUT INHIBITED"
              : !device.displayAwake
                ? "DISPLAY SLEEP SIMULATED · AUDIO INDEPENDENT"
                : "DESIGNED FOR LISTENING"))}
        </span>
        <span>
          <BuildBadge snapshot={snapshot} offline={offline} />
        </span>
      </footer>
    </main>
  );
  if(!firstSnapshot&&!offline&&new URLSearchParams(location.search).get('display')==='dsi-production')return <main className="appliance-boot" aria-label={tr('Starting TuneBox')}><strong>TuneBox</strong><span className="ui-spinner"/></main>;
  if(!setupDismissed&&(snapshot.onboardingRequired||deviceUpdates?.info?.manager?.managed&&!deviceUpdates.info.manager.simulated&&deviceUpdates.info.manager.setupComplete===false&&!snapshot.preferences?.setupCompleted)&&!snapshot.preferences?.setupDeferred&&new URLSearchParams(location.search).get('screen')==='1')return <div className="wizard-skin" data-theme={theme.id} style={themeVariables(theme)}><FirstStartWizard snapshot={snapshot} offline={offline} onComplete={()=>{setSetupDismissed(true);fetch('/api/state').then(r=>r.json()).then(setSnapshot).catch(()=>{});}}/></div>;
  return lab && !embedded ? (
    <TestWorkbench
      gui2={gui2}
      snapshot={snapshot}
      offline={offline}
      prefs={prefs}
      send={send}
      now={clock}
      simulatorProps={simulatorProps}
      product={product}
      onReplayStartup={() => setStartupPreview((v) => v + 1)}
    />
  ) : mode ? (
    <DisplayViewport mode={mode}>{tr(product)}</DisplayViewport>
  ) : (
    product
  );
}
class AppBoundary extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch(error) {
    console.error("DAW ONE display-r3", error);
  }
  render() {
    return this.state.error ? (
      <section role="alert" className="appliance-recovery">
        <h1>{tr("TuneBox could not start the display.")}</h1>
        <p>{tr("Restart the display to try again. Your saved settings are retained.")}</p>
        <button onClick={() => location.reload()}>{tr("Restart display")}</button>
      </section>
    ) : (
      this.props.children
    );
  }
}
installPressFeedback();
installScrollCalm();
createRoot(document.getElementById("root")).render(
  <AppBoundary>
    <DeviceUpdatesProvider>{new URLSearchParams(location.search).get('setup')==='phone'?<PhoneSetup/>:<><App /><ApplianceHandoff/></>}</DeviceUpdatesProvider>
  </AppBoundary>,
);
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});

import './sources.css';
import './now-playing-clean.css';
import './scale-3-29-1.css';
import './scale-3-29-2.css';
import './polish-3-29-4.css';
import './polish-3-29-5.css';
import './polish-3-29-9.css';
import './polish-3-30-1.css';
import './polish-3-30-4.css';
import './polish-3-30-5.css';
import './polish-3-30-7.css';
import './tick-check.css';
import './smooth-3-30-12.css';
