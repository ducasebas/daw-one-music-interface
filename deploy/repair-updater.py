#!/usr/bin/env python3
"""One-time tool repair for the manual offline installer. Never changes power/audio or starts an install."""
import argparse
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys
import tempfile
from urllib.request import Request, urlopen


REPOSITORY = 'ducasebas/daw-one-music-interface'
# This recovery tool accepts only these reviewed file contents, even at another Git commit.
PATCHES = {
    'update.mjs': '3a511804e5d2a408a9e529188adda003997217bfd9d8b4d949be364588ebe3ba',
    'appliance.mjs': '531ba6118162a3bcc6bb12a7d241d946efaba2a16974b4949076be7ac148c4fa',
    'policy.mjs': '14195db01f363f9dccc13576cdf3c1a86119efe08c8cd4276bc37228db8baf4e',
}
FILES = ('post-update.mjs', 'update.mjs', 'policy.mjs', 'appliance.mjs', 'maintenance.mjs',
         'prepare-runtime.mjs', 'local-http.mjs', 'releases.mjs', 'verify-tree.mjs',
         'safe-extract.py', 'settings.mjs')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def regular(path):
    info = path.lstat()
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.geteuid() or info.st_mode & 0o022:
        raise ValueError('Untrusted recovery file: ' + path.name)
    if not 0 < info.st_size <= 1048576:
        raise ValueError('Invalid recovery file size: ' + path.name)
    return path.read_bytes()


def trusted_directory(path):
    for parent in (path, *path.parents):
        info = parent.lstat()
        if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.geteuid() or info.st_mode & 0o022:
            raise ValueError('Untrusted recovery directory: ' + str(parent))


def download(commit, name):
    url = f'https://raw.githubusercontent.com/{REPOSITORY}/{commit}/deploy/ota/{name}'
    with urlopen(Request(url, headers={'User-Agent': 'TuneBox-updater-repair'}), timeout=30) as reply:
        if reply.geturl() != url:
            raise ValueError('Unexpected recovery download redirect')
        return reply.read(1048577)


def execute(command):
    return subprocess.check_output(command, stderr=subprocess.PIPE, timeout=30, text=True)


def idle(base, run):
    state = run(['systemctl', '--no-pager', 'show', 'daw-one-update.service', '-p', 'ActiveState', '--value']).strip()
    if state not in ('inactive', 'failed'):
        raise ValueError('The updater is busy; no repair was made')
    if any((base/name).exists() or (base/name).is_symlink() for name in ('request.json', 'pending.json')):
        raise ValueError('An update request or recovery is pending; no repair was made')


def repair(current, target, base, commit, *, fetch=download, run=execute, report=print):
    if not re.fullmatch('[a-f0-9]{40}', commit):
        raise ValueError('A complete immutable Git commit is required')
    idle(base, run)
    manifest = json.loads(regular(current/'release-manifest.json'))
    if manifest.get('schema') != 1 or not isinstance(manifest.get('files'), list):
        raise ValueError('The installed release inventory is invalid')
    signed = {item['path']: item['sha256'] for item in manifest['files']}
    publisher, checker = current/'deploy/host-files.py', current/'deploy/manager/check-imports.mjs'
    for path in (publisher, checker):
        if digest(regular(path)) != signed.get(str(path.relative_to(current))):
            raise ValueError('An installed recovery helper differs from its release inventory')
    before = {}
    for name in FILES:
        data = regular(target/name)
        source = 'shared/update-settings.js' if name == 'settings.mjs' else 'deploy/ota/'+name
        if digest(data) not in (signed.get(source), PATCHES.get(name)):
            raise ValueError('Updater differs from the installed release: ' + name)
        before[name] = data
    # Do not silently drop unfamiliar entries from the startup inventory.
    inventory = regular(target/'updater.sha256').decode()
    expected_names = {str(target/name) for name in FILES}
    entries = [re.fullmatch(r'([a-f0-9]{64})  (.+)', line) for line in inventory.splitlines()]
    if len(entries) != len(FILES) or any(entry is None for entry in entries):
        raise ValueError('The updater startup inventory is invalid')
    if {entry[2] for entry in entries} != expected_names:
        raise ValueError('The updater startup inventory has unexpected files')
    run(['/usr/bin/sha256sum', '--strict', '--check', '--quiet', str(target/'updater.sha256')])
    if all(digest(before[name]) == checksum for name, checksum in PATCHES.items()):
        report('The checked updater repair is already installed. No files changed.', flush=True)
        return
    with tempfile.TemporaryDirectory(prefix='.tunebox-updater-repair-', dir=target.parent) as directory:
        stage = Path(directory)
        for name, data in before.items():
            (stage/name).write_bytes(data)
        for name, checksum in PATCHES.items():
            report('Checking updater repair: ' + name, flush=True)
            data = fetch(commit, name)
            if not isinstance(data, bytes) or not 0 < len(data) <= 1048576 or digest(data) != checksum:
                raise ValueError('Recovery download checksum mismatch: ' + name)
            (stage/name).write_bytes(data)
        for path in stage.iterdir():
            path.chmod(0o644)
        run(['/usr/bin/node', str(checker), str(stage), 'update.mjs'])
        backup = Path(tempfile.mkdtemp(prefix='updater-repair-backup-', dir=base))
        backup.chmod(0o700)
        for name, data in before.items():
            with (backup/name).open('wb') as stream:
                os.fchmod(stream.fileno(), 0o644)
                stream.write(data)
                stream.flush()
                os.fsync(stream.fileno())
        for parent in (backup, base):
            descriptor = os.open(parent, os.O_RDONLY | os.O_DIRECTORY)
            try:
                os.fsync(descriptor)
            finally:
                os.close(descriptor)
        # Check again after downloads, while the caller still owns the original update lock.
        idle(base, run)
        try:
            report('Publishing the checked updater files; no GUI install is started.', flush=True)
            run(['/usr/bin/python3', str(publisher), 'tree', str(stage), str(target), '--inventory', 'updater.sha256'])
            run(['/usr/bin/sha256sum', '--strict', '--check', '--quiet', str(target/'updater.sha256')])
            for name in PATCHES:
                if digest(regular(target/name)) != PATCHES[name]:
                    raise ValueError('Installed repair readback mismatch')
        except BaseException:
            try:
                run(['/usr/bin/python3', str(publisher), 'tree', str(backup), str(target), '--inventory', 'updater.sha256'])
                run(['/usr/bin/sha256sum', '--strict', '--check', '--quiet', str(target/'updater.sha256')])
            except BaseException:
                raise RuntimeError('Repair and rollback failed. Keep the backup: ' + str(backup)) from None
            raise RuntimeError('Repair failed; the previous updater was restored. Backup: ' + str(backup)) from None
        report('Updater repaired. Backup: ' + str(backup), flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true', required=True)
    parser.add_argument('--commit', required=True)
    args = parser.parse_args()
    if os.geteuid() != 0:
        raise ValueError('Run the approved recovery command with sudo')
    current = Path('/opt/daw-one').resolve(strict=True)
    target, base = Path('/usr/local/lib/daw-one-updater'), Path('/var/lib/daw-one-updater')
    for directory in (current, target, base):
        trusted_directory(directory)
    # Keep the existing lock inode. Never remove the lock or change requests/installed metadata.
    descriptor = os.open('/run/daw-one-update.lock', os.O_RDWR | os.O_NOFOLLOW | os.O_NONBLOCK)
    try:
        info = os.fstat(descriptor)
        if not stat.S_ISREG(info.st_mode) or info.st_uid != 0:
            raise ValueError('The update lock is not a regular file')
        fcntl.flock(descriptor, fcntl.LOCK_EX | fcntl.LOCK_NB)
        repair(current, target, base, args.commit)
    finally:
        os.close(descriptor)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        # Commands, credentials and arbitrary child stderr are never printed.
        print('Updater repair stopped: ' + (str(error) if isinstance(error, (ValueError, RuntimeError)) else type(error).__name__), file=sys.stderr)
        raise SystemExit(1)
