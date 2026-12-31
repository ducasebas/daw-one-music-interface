#!/bin/bash
# TuneBox tick check: READ-ONLY. It changes no setting, volume, gain, EQ, service or file outside its own report.
#
# Use on the Pi (over SSH), with music playing softly where the ticks happen:
#   bash tick-check.sh            snapshot, then 3 minutes of measuring; press Enter every time you hear a tick
#   bash tick-check.sh 300        same, measuring 300 seconds
#   bash tick-check.sh 0          snapshot only
# The report is written to ~/tunebox-ticks-<date>.txt; send that file.
set -uo pipefail
SECONDS_TO_WATCH="${1:-180}"
OUT="$HOME/tunebox-ticks-$(date +%Y%m%d-%H%M%S).txt"
API="http://127.0.0.1:3001"
exec > >(tee "$OUT") 2>&1

h(){ printf '\n===== %s =====\n' "$*"; }
run(){ printf '$ %s\n' "$*"; timeout 10 "$@" 2>&1 | head -n "${LINES_MAX:-60}"; }
api(){ printf '$ GET %s\n' "$1"; curl -s -m 5 "$API$1" | head -c "${2:-6000}"; printf '\n'; }

CARD=""
for c in /proc/asound/card[0-9]*; do [[ -r $c/id ]] && grep -qi louder "$c/id" && CARD="$c"; done
CARDID=$([[ -n $CARD ]] && cat "$CARD/id" || echo "")
SUB="$CARD/pcm0p/sub0"

printf 'TuneBox tick check (read-only) — %s\n' "$(date -Is)"

h "1. Device and version"
tr -d '\0' </proc/device-tree/model 2>/dev/null; echo
uname -a; uptime
api /api/health 1500

h "2. Power and throttling (under-voltage can give ticks)"
if command -v vcgencmd >/dev/null; then
  run vcgencmd get_throttled
  echo "   (0x0 = fine; bit 0/16 = under-voltage now/since boot, bit 1/17 = frequency capped, bit 2/18 = throttled)"
  run vcgencmd measure_volts core; run vcgencmd measure_temp; run vcgencmd measure_clock arm
fi
api /api/power 3000

h "3. CPU frequency changes (a frequency step can click on some boards)"
for f in scaling_governor scaling_cur_freq scaling_min_freq scaling_max_freq; do printf '%s: %s\n' "$f" "$(cat /sys/devices/system/cpu/cpu0/cpufreq/$f 2>/dev/null)"; done
grep -E '^\s*(arm_freq|arm_freq_min|force_turbo|over_voltage|dtoverlay|dtparam=audio|gpu_freq|core_freq)' /boot/firmware/config.txt /boot/config.txt 2>/dev/null

h "4. Audio output (ALSA): rate, format, buffer size"
run aplay -l
if [[ -n $CARD ]]; then
  echo "Card: $CARD ($CARDID)"
  echo "--- hw_params (what the amplifier really gets)"; cat "$SUB/hw_params" 2>/dev/null
  echo "--- sw_params"; cat "$SUB/sw_params" 2>/dev/null
  echo "--- status"; cat "$SUB/status" 2>/dev/null
  echo "   A small buffer_size/period_size makes underruns (ticks) more likely; rate 44100 vs 48000 matters below."
else echo "Louder card not found"; fi
for f in /etc/asound.conf "$HOME/.asoundrc"; do [[ -r $f ]] && { echo "--- $f"; cat "$f"; }; done

h "5. Amplifier controls (read only)"
[[ -n $CARDID ]] && LINES_MAX=120 run amixer -c "$CARDID" contents
api /api/audio 6000

h "6. Player (Squeezelite): options, priority, resampling"
PID=$(pgrep -x squeezelite | head -1)
if [[ -n $PID ]]; then
  echo "pid $PID"; tr '\0' ' ' </proc/$PID/cmdline; echo
  echo "   -o plughw: lets ALSA convert the rate if the song's rate differs from the card; -a/-b set the buffers."
  ps -o pid,ni,pri,rtprio,cls,pcpu,rss,comm -p "$PID"
  command -v chrt >/dev/null && chrt -p "$PID"
else echo "squeezelite not running"; fi
run systemctl show tunebox-player.service -p ActiveState -p SubState -p NRestarts -p ExecMainStartTimestamp

h "7. What TuneBox is doing to the sound right now"
api /api/playback/diagnostics 3000
api /api/state 8000
echo
echo "   Look for: automatic sound (automaticDsp / enabled), volume make-up, outputVolume, audio analysis / PCM reader."
pgrep -a pcm-reader || echo "PCM reader (audio analysis): not running"

h "8. Other programs on the I2C bus (amplifier, power and sensors share it)"
command -v fuser >/dev/null && fuser -v /dev/i2c-* 2>&1 | head -20
for s in daw-one-sensors daw-one-power daw-one-manager daw-one-measurement daw-one-bluealsa daw-one-spotify; do
  printf '%-24s %s\n' "$s" "$(systemctl is-active $s.service 2>/dev/null)"
done

h "9. Wi-Fi (radio bursts can couple into speaker wiring)"
command -v iw >/dev/null && { run iw dev wlan0 get power_save; run iw dev wlan0 link; }

h "10. Kernel messages about sound, power and I2C"
LINES_MAX=60 run bash -c "dmesg 2>/dev/null | grep -iE 'under-voltage|voltage|throttl|xrun|underrun|snd|tas58|louder|i2c|pcm' | tail -60"

h "11. Recent warnings from player and TuneBox (last 30 minutes)"
for u in tunebox-player daw-one daw-one-manager; do
  echo "--- $u"; journalctl -u "$u.service" --since -30min -p warning --no-pager 2>/dev/null | tail -25
done

h "12. Busiest processes"
ps -eo pid,ni,pcpu,rss,comm --sort=-pcpu | head -15

[[ $SECONDS_TO_WATCH -gt 0 ]] || { printf '\nSnapshot done. Report: %s\n' "$OUT"; exit 0; }

h "13. Measuring for $SECONDS_TO_WATCH s — press Enter every time you hear a tick (Ctrl+C stops early)"
echo "Columns: time | ALSA state | hw_ptr step (irregular = stall) | avail | cpu MHz | throttled | wlan tx KB/s | amp controls changed"
prev_ptr=""; prev_tx=0; prev_mix=""; t_end=$((SECONDS+SECONDS_TO_WATCH)); last_slow=0
txfile=/sys/class/net/wlan0/statistics/tx_bytes
sample(){
  local st="-" ptr="" avail="-" step="-" mhz thr="-" tx=0 txr="-" mix="" changed=""
  if [[ -r $SUB/status ]]; then
    # Lines look like "state: RUNNING" and "hw_ptr      : 123456".
    while read -r k a b _; do case $k in state:) st=$a;; hw_ptr) ptr=$b;; avail) avail=$b;; esac; done <"$SUB/status"
    [[ -n $prev_ptr && -n $ptr ]] && step=$((ptr-prev_ptr)); prev_ptr=$ptr
  fi
  mhz=0; [[ -r /sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq ]] && read -r mhz </sys/devices/system/cpu/cpu0/cpufreq/scaling_cur_freq; mhz=$((${mhz:-0}/1000))
  if (( SECONDS-last_slow >= 1 )); then
    last_slow=$SECONDS
    command -v vcgencmd >/dev/null && thr=$(vcgencmd get_throttled | cut -d= -f2)
    [[ -r $txfile ]] && { read -r tx <"$txfile"; (( prev_tx )) && txr=$(( (tx-prev_tx)/1024 )); prev_tx=$tx; }
    [[ -n $CARDID ]] && { mix=$(amixer -c "$CARDID" contents 2>/dev/null | grep ': values=' | tr -d ' \n'); [[ -n $prev_mix && $mix != "$prev_mix" ]] && changed="AMP-CHANGED"; prev_mix=$mix; }
  fi
  printf '%s | %-8s | %6s | %6s | %4s | %-9s | %5s | %s\n' "$(date +%T.%3N)" "$st" "$step" "$avail" "$mhz" "$thr" "$txr" "$changed"
}
# Ticks typed by the listener go into the same report.
LISTENER=""
if [[ -t 0 ]]; then ( while (( SECONDS < t_end )); do if read -r -t 1 _; then printf '%s | ********** TICK HEARD **********\n' "$(date +%T.%3N)"; fi; done ) & LISTENER=$!
else echo "(no keyboard attached: ticks cannot be marked, measuring only)"; fi
trap '[[ -n $LISTENER ]] && kill $LISTENER 2>/dev/null; printf "\nStopped. Report: %s\n" "$OUT"; exit 0' INT
while (( SECONDS < t_end )); do sample; sleep 0.25; done
[[ -n $LISTENER ]] && kill $LISTENER 2>/dev/null

h "14. Kernel and player messages during the measurement"
dmesg 2>/dev/null | grep -iE 'under-voltage|xrun|underrun|i2c|snd|tas58' | tail -20
journalctl -u tunebox-player.service -u daw-one.service --since "-$((SECONDS_TO_WATCH+5))s" --no-pager 2>/dev/null | tail -40
printf '\nDone. Report: %s\n' "$OUT"
