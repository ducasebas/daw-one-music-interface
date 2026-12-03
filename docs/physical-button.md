# Physical power button

Button settings are included in the approved READY candidate; not physically installed. Pin assignment,
halt wake, lamp control and EEPROM configuration still require the actual hardware.

## Switch and running-state behavior

The selected Adafruit 3350 has one normally open momentary contact and an electrically
separate common-anode RGB ring. Its two switch terminals carry a logic input and
ground, not the amplifier supply. The four lamp terminals require a separate driver.
The product permits a 3–6 V lamp supply with built-in resistors; no lamp voltage is
to be applied to a Raspberry Pi GPIO. Three transistor outputs can control the lamp
channels without passing their current through the Pi GPIOs.

Settings → System → Physical power button offers large choices with the common
Save, Cancel and Restore defaults controls:

| Gesture | Default | Other choices |
| --- | --- | --- |
| Short press, display awake | Screen rest; music continues | Local audio standby |
| Short press, display asleep | Wake and open Now Playing | Always retained |
| Hold for three seconds | Clean software power off | Screen rest, local audio standby, do nothing |

Wake does not issue Music Assistant play or room/group commands. Local standby uses
the existing local mute/restore path. A long hold sends one action and cannot also
send a short action when released. The earlier local reader prototype requires a switch held at reader startup
to be released before accepting a new press; that optional reader refresh is
deferred from this light OTA. This protects against treating the
press used for boot as a shutdown request. Physical power off displays shutdown
feedback and blocks app input, as does the existing on-screen power control.

The short action retains the existing top-level preference key. The long action is
stored inside `prefs.button`; rollback to the earlier settings reader does not
invalidate the complete settings file.

## Starting a halted Pi 4

Software is not running after halt. Starting with the same switch therefore needs
a hardware wake path, in addition to the running-state GPIO input. Raspberry Pi
documents GPIO3 and GLOBAL_EN for Pi 4 halt wake, subject to EEPROM settings.
GPIO3 is the I²C clock in this installation. Directly grounding it throughout a long
press can block the HAT and sensors. The button must not bridge the input GPIO,
GPIO3, RUN and GLOBAL_EN together. Pulling RUN/GLOBAL_EN low while running can reset
the computer rather than perform a clean shutdown.

Use a separate wake-interface circuit which distinguishes running from halted and
requires a fresh press after shutdown. A small always-powered controller is one
implementation; it can also drive the RGB ring. It forwards ordinary short/long
gestures to a verified free Pi GPIO and enables an open-drain wake pulse only after
halt has been confirmed. Any GLOBAL_EN level needs isolation from the controller's
logic inputs. A held shutdown press, lost app connection, controller restart or
unknown state must never produce a reset pulse. This is a functional requirement,
not a validated component schematic or a claim that a controller is mandatory.

The precise interface, independent halt indication, pin map, LED driver and EEPROM
settings have not been selected or physically validated. No GPIO or EEPROM setting
is assigned automatically. Do not change EEPROM remotely as part of recovery.
The HAT's 20 V supply can remain connected during a software halt; this feature
does not claim zero consumption or physically disconnected power.

## Deliberate installation and acceptance

The optional `deploy/install-button.sh --gpio VERIFIED_FREE_BCM_GPIO` installs only
the reader after pin/wiring verification. It does not install a halt-wake circuit.
Atomic reader/unit installation, its startup hash check and backend-restart
independence belong to the deferred reader prototype, not to this light OTA. The GPIO is explicit;
I²C/I²S/reset pins are refused. Ordinary OTA does not install or reconfigure this
optional reader or perform a complete host refresh merely because its source
changed. An already installed older reader needs this deliberate installer refresh
for the held-at-boot and service-dependency changes.

On hardware, verify bounce rejection, one short action, one held action, release
after a long action, wake to Now Playing, local/group playback independence,
backend restart, updates refusing shutdown, clean halt and a fresh press to boot.
Hold the button through boot once to confirm that it does not immediately shut
down. Bench validation of the interface must precede claims of reliable halt wake.

References: [switch specification](https://www.adafruit.com/product/3350),
[Pi 4 EEPROM wake settings](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#WAKE_ON_GPIO),
[HAT pinout](https://github.com/sonocotta/raspberry-media-center#boards-pinout).

The optional reader/installer refresh is deferred when delivering READY through
the installed-3.26 light OTA route. Existing host reader bytes remain unchanged;
the held-at-boot improvement in the earlier local prototype is not shipped by
this OTA. Wake circuitry and pin verification still require deliberate hardware work.
