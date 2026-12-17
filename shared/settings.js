import {shareDefaults,shareSettings} from './share.js';
import {presentationTiming} from './presentation-timing.js';
import {referenceTiming} from './timing-reference.js';
import { screenSettings } from "./wall.js";
import {widgetSelection,widgetDefaults,restWidgetSelection} from "./now-playing.js";
import {telemetrySelection,telemetryDefaults} from "./telemetry.js";
import {soundSettings,soundDefaults} from "./dsp-settings.js";
import {buttonSettings} from './button-settings.js';
export const defaults = {
  // New TuneBoxes start from the measured reference, not from zero; a device's own measurement overrides it.
  timing: presentationTiming(referenceTiming.timing),
  syncAutomatic: false,
  seekEnabled: true,
  visualizer: "off",
  // 3.29.6: beat looks on the locked tempo (they need the audio measurement and stay still without it).
  beatPulse: true,
  beatGlow: true,
  visualizerBands: 32,
  visualizerSensitivity: 0,
  visualizerResponse: 'natural',
  graphicsMode: 'auto',
  headerClock: true,
  volume: 32,
  volumeControl: "linear",
  volumeLimitConfigured: false,
  brightness: 80,
  artwork: "cover",
  correction: 0,
  startupAnimation: 'auto',
  backdrop: 'art',
  widgets: [...widgetDefaults],
  // 3.17.6: the default Now Playing is clean; the widget strip is a look the owner can choose under Skins.
  nowPlayingLook: 'clean',
  telemetry: [...telemetryDefaults],
  font: 'inter',
  keepPlaying: true,
  sound: {...soundDefaults},
  share: {...shareDefaults},
  animations: 'on',
  albumStories: 'on',
  // 3.26: the volume slider drags freely up to this level; above it only step by step (100 = no limit).
  volumeDragLimit: 60,
  muteVolume: 2,
  // 3.28.5: how long the volume pop-up stays after the last touch.
  volumePopupMs: 2500,
  // 3.28.6: the Now Playing player bar slides away after this many idle seconds (0 = never).
  // 3.29.10 (owner, 17 December 2026: "Footer verbergt niet automatisch. Header wel, maar pas na 1:30 min"): the player
  // bar stays by default and the menu bar slides away after 90 s.
  footerAutoHide: 0,
  headerHideSeconds: 90,
  volumePopupGlass: true,
  nowPlayingEffects: false,
  button: buttonSettings(),
};
export const volumeDragLimits=Object.freeze([30,40,50,60,70,80,100]);
export const footerAutoHideSeconds=Object.freeze([0,5,10,20,30,60]);
export const headerHideChoices=Object.freeze([5,10,30,60,90,120,300]);
export const volumePopupDurations=Object.freeze([1500,2500,4000,6000]);
export function settings(input = {}) {
  input = input && typeof input === "object" ? input : {};
  return {
    timing: presentationTiming(input.timing===undefined?referenceTiming.timing:input.timing),
    syncAutomatic: input.syncAutomatic===true,
    seekEnabled: typeof input.seekEnabled==='boolean'?input.seekEnabled:true,
    volumeLimitConfigured: input.volumeLimitConfigured===true,
    startupAnimation: ['off','auto','video','still'].includes(input.startupAnimation)?input.startupAnimation:'auto',
    screen: screenSettings(input.screen),
    backdrop: input.backdrop === 'off' ? 'off' : 'art',
    font: ['inter','manrope-heavy','skin'].includes(input.font) ? input.font : 'inter',
    keepPlaying: input.keepPlaying !== false,
    sound: soundSettings(input.sound),
    share: shareSettings(input.share),
    animations: input.animations === 'off' ? 'off' : 'on',
    albumStories: input.albumStories === 'off' ? 'off' : 'on',
    volumeDragLimit: volumeDragLimits.includes(input.volumeDragLimit) ? input.volumeDragLimit : defaults.volumeDragLimit,
    muteVolume: Number.isInteger(input.muteVolume)&&input.muteVolume>=0&&input.muteVolume<=10?input.muteVolume:defaults.muteVolume,
    volumePopupGlass: input.volumePopupGlass !== false,
    nowPlayingEffects: input.nowPlayingEffects === true,
    // The old default (10 s) is moved once to the new default; a time chosen after that is kept (barDefaults marks it).
    footerAutoHide: input.barDefaults!==2&&input.footerAutoHide===10 ? defaults.footerAutoHide : footerAutoHideSeconds.includes(input.footerAutoHide) ? input.footerAutoHide : defaults.footerAutoHide,
    headerHideSeconds: headerHideChoices.includes(input.headerHideSeconds) ? input.headerHideSeconds : defaults.headerHideSeconds,
    barDefaults: 2,
    volumePopupMs: volumePopupDurations.includes(input.volumePopupMs) ? input.volumePopupMs : defaults.volumePopupMs,
    button: buttonSettings(input.button),
    widgets: widgetSelection(input.widgets),
    restWidgets: restWidgetSelection(input.restWidgets),
    widgetPlacement: input.widgetPlacement === 'top' ? 'top' : 'bottom',
    nowPlayingLook: input.nowPlayingLook === 'widgets' ? 'widgets' : 'clean',
    telemetry: telemetrySelection(input.telemetry),
    headerAutoHide: input.headerAutoHide !== false,
    headerClock: input.headerClock !== false,
    graphicsMode: ['auto','smooth','full'].includes(input.graphicsMode)?input.graphicsMode:'auto',
    visualizerSensitivity: Number.isFinite(input.visualizerSensitivity)?Math.max(-12,Math.min(12,Math.round(input.visualizerSensitivity))):0,
    visualizerResponse: ['quick','natural','relaxed'].includes(input.visualizerResponse)?input.visualizerResponse:'natural',
    visualizer: ["light","meters","spectrum"].includes(input.visualizer)?input.visualizer:"off",
    beatPulse: input.beatPulse!==false,
    beatGlow: input.beatGlow!==false,
    visualizerBands: input.visualizerBands===16?16:32,
    volumeControl: input.volumeControl === "circular" ? "circular" : "linear",
    volume: Number.isFinite(input.volume)
      ? Math.max(0, Math.min(100, input.volume))
      : defaults.volume,
    brightness: Number.isFinite(input.brightness)
      ? Math.max(10, Math.min(100, input.brightness))
      : defaults.brightness,
    artwork: input.artwork === "video" ? "video" : "cover",
    correction: Number.isFinite(input.correction)
      ? Math.max(-600, Math.min(600, input.correction))
      : 0,
  };
}

/** 3.29.2 (owner): the light bars follow the Smooth graphics setting; a stored 'light' choice is the spectrum view. */
export function shownVisualizer(mode,lowPower=false){
  if(mode==='light'||mode==='spectrum')return lowPower?'light':'spectrum';
  return mode||'off';
}
