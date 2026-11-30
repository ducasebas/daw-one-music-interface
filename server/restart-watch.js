/**
 * 3.18: notice an unexpected restart. The app records the kernel boot it runs in and, when it is stopped normally
 * (systemd sends SIGTERM on a clean reboot, shutdown or app restart), marks that stop as clean. If the next start is in
 * a new boot and the previous one never stopped cleanly, the Pi lost power or was reset (hang → watchdog). The
 * Raspberry Pi bootloader's reset status tells those two apart where it is available. Read-only on the hardware.
 */
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {atomicJson,readJson} from '../deploy/manager/io.mjs';
import {bootId} from './boot-rooms.js';

export const noticeLifetimeMs = 3 * 24 * 60 * 60 * 1000;
/** PM_RSTS from /proc/device-tree/chosen/bootloader/rsts (big-endian): 0x20 watchdog reset, 0x1000 power-on. */
export function resetReason(read = readFileSync) {
  try {
    const data = read('/proc/device-tree/chosen/bootloader/rsts');
    if (!data || data.length < 4) return null;
    const value = data.readUInt32BE(0);
    if (value & 0x20) return 'watchdog';
    if (value & 0x1000) return 'power';
    return null;
  } catch { return null; }
}
export class RestartWatch {
  constructor({directory, currentBoot = bootId(), now = Date.now, read = readJson, write = atomicJson, reason = resetReason} = {}) {
    this.path = join(directory, 'restart-watch.json'); this.now = now; this.write = write; this.currentBoot = currentBoot;
    let previous = {}; try { previous = read(this.path) || {}; } catch {}
    let notice = previous.notice && Number.isFinite(Date.parse(previous.notice.at)) && now() - Date.parse(previous.notice.at) < noticeLifetimeMs ? previous.notice : null;
    if (currentBoot && previous.bootId && previous.bootId !== currentBoot && previous.cleanStop !== true)
      notice = {at: new Date(now()).toISOString(), lastSeen: typeof previous.lastSeen === 'string' ? previous.lastSeen : null, reason: reason()};
    this.state = {bootId: currentBoot, lastSeen: new Date(now()).toISOString(), cleanStop: false, notice};
    this.save();
  }
  save() { try { this.write(this.path, this.state); } catch {} }
  /** Called about once a minute, so the notice can say roughly when TuneBox was last running. */
  heartbeat() { this.state = {...this.state, lastSeen: new Date(this.now()).toISOString(), cleanStop: false}; this.save(); }
  stopped() { this.state = {...this.state, lastSeen: new Date(this.now()).toISOString(), cleanStop: true}; this.save(); }
  notice() { return this.state.notice || null; }
}
