# Runtime checks after the FLOW recovery

Local candidate, not published. This does not establish the physical cause of the
earlier power interruption or of the damaged runtime files.

## Observations and limits

The installed FLOW backend repeatedly failed with `ERR_INVALID_PACKAGE_CONFIG`
while importing Express. A subsequent SSH health check confirmed the FLOW build,
`ok: true` and a connected Music Assistant, but `deploymentCommit: null`.
The public health function returns null for a missing, unreadable or invalid
deployment marker. Its underlying file state has not yet been supplied, so the
exact marker fault is still open. These observations do not prove a missed update,
watchdog reset, storage fault or power fault.

The recovery script required both the expected build and commit. It kept waiting
even once the HTTP backend worked because the commit remained null. Its message
incorrectly described this as an unavailable backend. The corrected local recovery
tool distinguishes connectivity from release identity; it restores only the public
marker after checking the committed release inventory. That corrected tool has not
been installed on the Pi. The recovery tool and private diagnosis stay outside the
public repository; this document contains only technical findings.

## Candidate safeguards

- Write the public deployment marker through a unique temporary file, explicitly
  set mode 0644 despite the updater's private umask, flush it, rename it, flush the
  parent directory and read back the exact commit. Refuse symlink targets.
- Before activation, run Node as `dawone` with a clean environment and the ESM
  loader used by the backend. Import all declared production packages and verify
  that the same user can read the exact deployment identity. This does not start
  the backend, connect to Music Assistant or touch audio/GPIO/PD hardware.
- Retain the existing health check after activation, including the expected
  backend build, commit, frontend document and assets. A failed activation keeps
  the existing journal/rollback behavior.
- A channel check may report up to date only if live backend health and identity
  match the locally installed release. An older signed channel release is compared
  with the newer installed identity, without encouraging downgrade.
- Keep the optional button installer outside automatic host maintenance. Its
  changes do not justify rerunning display, networking or power configuration.

The public signed inventory covers application and deployment source, while npm
dependencies are materialized on the Pi from the lockfile. A correct source archive
alone does not establish that installed dependencies or the separate deployment
marker are readable. Preflight tests address that gap; they do not prevent later
physical damage or guarantee that storage remains intact after installation.

The first delivery still runs through the updater already installed on the Pi.
Its existing post-activation build/commit/asset checks and rollback remain the
safety gate for that delivery. The additional preparation checks take effect when
the new updater helpers are installed. Respect an existing `applianceUpdates`
opt-out; do not silently enable maintenance or a full host refresh to obtain them.

The combined [readiness candidate](device-readiness.md) has now been compared with
the actual published FLOW package. Its `update-tools` path was exercised through
FLOW's original caller in a filesystem/service sandbox: only the manager restarted,
and the display controller's inventory stayed unchanged. This verifies that delivery
route in the sandbox; it does not establish a successful installation on the Pi.
