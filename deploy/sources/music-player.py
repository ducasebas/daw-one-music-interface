"""Reconnect only the existing TuneBox Squeezelite endpoint; preserve every audio option."""
import json
import os
from pathlib import Path
import re
import runpy
import subprocess
import sys
import tempfile
import base64

def player_arguments(argv, host):
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9.-]{0,252}', host):
        raise ValueError('Use the selected local music server hostname')
    if not argv or Path(argv[0]).name != 'squeezelite':
        raise ValueError('The local service is not Squeezelite')
    if argv.count('-o') != 1 or argv[argv.index('-o') + 1] != 'plughw:CARD=LouderRaspberry,DEV=0':
        raise ValueError('Verify the local Louder output before reconnecting it')
    output = [argv[0]]
    i = 1
    while i < len(argv):
        value = argv[i]
        if value == '-s':
            if i + 1 >= len(argv) or argv[i + 1].startswith('-'):
                raise ValueError('The existing server argument is incomplete')
            i += 2
        elif value.startswith('-s') and len(value) > 2 and not value.startswith('--'):
            i += 1
        else:
            output.append(value)
            i += 1
    return output + ['-s', host]

def atomic(path, content, mode=0o644):
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, temp = tempfile.mkstemp(prefix='.server-', dir=path.parent)
    try:
        os.fchmod(fd, mode)
        with os.fdopen(fd, 'wb') as stream:
            stream.write(content)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(temp, path)
        parent = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
        try:
            os.fsync(parent)
        finally:
            os.close(parent)
    finally:
        Path(temp).unlink(missing_ok=True)

def reconnect(host, query=subprocess.check_output, run=subprocess.check_call, override=Path('/etc/systemd/system/tunebox-player.service.d/99-tunebox-source-server.conf'), journal=Path('/var/lib/daw-one-manager/player-server-pending.json')):
    helper = runpy.run_path(str(Path(__file__).parent.parent / 'audio/player-export.py'))
    raw = json.loads(query(['busctl', '--json=short', 'get-property', 'org.freedesktop.systemd1', helper['UNIT_PATH'], 'org.freedesktop.systemd1.Service', 'ExecStartEx'], text=True, timeout=5))
    binary, argv, _, _ = helper['systemd_command'](raw)
    player_id = helper['existing_player_id'](argv)
    changed = player_arguments(argv, host)
    content = helper['systemd_override'](changed).encode()
    previous = override.read_bytes() if override.exists() else None
    if override.is_symlink():
        raise ValueError('Unexpected local player override')
    if journal.exists():
        raise ValueError('A previous player reconnection requires recovery')
    atomic(journal, json.dumps({'previous': base64.b64encode(previous).decode() if previous is not None else None}).encode(), 0o600)
    try:
        atomic(override, content)
        run(['systemctl', 'daemon-reload'], timeout=5)
        run(['systemctl', 'restart', 'tunebox-player.service'], timeout=10)
        if query(['systemctl', 'is-active', 'tunebox-player.service'], text=True, timeout=3).strip() != 'active':
            raise ValueError('The local player did not start')
    except Exception:
        if previous is None:
            override.unlink(missing_ok=True)
        else:
            atomic(override, previous)
        try:
            run(['systemctl', 'daemon-reload'], timeout=5)
            run(['systemctl', 'restart', 'tunebox-player.service'], timeout=10)
        except Exception:
            pass
        journal.unlink(missing_ok=True)
        raise ValueError('Local player reconnection failed; previous configuration was restored') from None
    journal.unlink(missing_ok=True)
    return {'playerId': player_id, 'reconnected': True}

def recover(override=Path('/etc/systemd/system/tunebox-player.service.d/99-tunebox-source-server.conf'), journal=Path('/var/lib/daw-one-manager/player-server-pending.json')):
    if not journal.exists():
        return
    raw = journal.read_bytes()
    if len(raw) > 32768 or journal.is_symlink():
        raise ValueError('Invalid local player recovery journal')
    previous = json.loads(raw)['previous']
    if previous is None:
        override.unlink(missing_ok=True)
    else:
        atomic(override, base64.b64decode(previous, validate=True))
    subprocess.check_call(['systemctl', 'daemon-reload'], timeout=5)
    journal.unlink()

if __name__ == '__main__':
    try:
        if sys.argv[1] == '--recover':
            recover()
        else:
            print(json.dumps(reconnect(sys.argv[1])))
    except Exception:
        print('The local player could not reconnect. Its previous configuration was retained.', file=sys.stderr)
        sys.exit(1)
