"""One-time updater tool publishing and recovery. No systemd, network, audio or PD writes."""
import importlib.util
import json
from pathlib import Path
import subprocess
import shutil
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('updater_repair_fixture', ROOT/'deploy/repair-updater.py')
repair = importlib.util.module_from_spec(spec)
spec.loader.exec_module(repair)


class UpdaterRepairTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory(prefix='tunebox-updater-repair-test-')
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        self.current, self.target, self.base = (self.root/name for name in ('current', 'updater', 'state'))
        for path in (self.current, self.target, self.base):
            path.mkdir(mode=0o700)
        self.old, self.payload, entries = {}, {}, []
        for name in repair.FILES:
            source = 'shared/update-settings.js' if name == 'settings.mjs' else 'deploy/ota/'+name
            # The delivered bootstrap is pinned to 3.28.1, independently of later source edits.
            data = (ROOT/'tests/fixtures/ota-3.28.1/updater'/name).read_bytes() if name in repair.PATCHES else (ROOT/source).read_bytes()
            if name in repair.PATCHES:
                self.payload[name] = data
                data += b'\n// installed baseline fixture\n'
            self.old[name] = data
            (self.target/name).write_bytes(data)
            entries.append({'path': source, 'sha256': repair.digest(data)})
        for source in ('deploy/host-files.py', 'deploy/manager/check-imports.mjs'):
            path = self.current/source
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes((ROOT/source).read_bytes())
            entries.append({'path': source, 'sha256': repair.digest(path.read_bytes())})
        self.manifest = json.dumps({'schema': 1, 'release': 'installed', 'files': entries}).encode()
        (self.current/'release-manifest.json').write_bytes(self.manifest)
        self.inventory()
        self.calls, self.fetches, self.messages = [], [], []
        self.commit = 'a'*40

    def inventory(self):
        (self.target/'updater.sha256').write_text(''.join(repair.digest((self.target/name).read_bytes())+'  '+str(self.target/name)+'\n' for name in repair.FILES))

    def command(self, args):
        self.calls.append(args)
        if args[0] == 'systemctl':
            self.assertEqual(args[1:], ['--no-pager', 'show', 'daw-one-update.service', '-p', 'ActiveState', '--value'])
            return 'inactive\n'
        return subprocess.check_output([shutil.which('node') if args[0] == '/usr/bin/node' else args[0], *args[1:]], stderr=subprocess.PIPE, text=True, timeout=10)

    def fetch(self, commit, name):
        self.assertEqual(commit, self.commit)
        self.fetches.append(name)
        return self.payload[name]

    def apply(self, **options):
        return repair.repair(self.current, self.target, self.base, self.commit, fetch=options.get('fetch', self.fetch), run=options.get('run', self.command), report=lambda value, **kw: self.messages.append(value))

    def unchanged(self):
        self.assertEqual((self.current/'release-manifest.json').read_bytes(), self.manifest)
        for name, data in self.old.items():
            self.assertEqual((self.target/name).read_bytes(), data, name)

    def test_pinned_patch_contents_match_the_reviewed_updater(self):
        for name, expected in repair.PATCHES.items():
            self.assertEqual(repair.digest(self.payload[name]), expected, name)

    def test_real_atomic_publisher_repairs_only_tools_and_startup_inventory(self):
        (self.base/'installed.json').write_text('{"release":"installed","commit":"unchanged"}')
        self.apply()
        for name in repair.FILES:
            self.assertEqual((self.target/name).read_bytes(), self.payload.get(name, self.old[name]), name)
        self.assertEqual((self.current/'release-manifest.json').read_bytes(), self.manifest)
        self.assertEqual((self.base/'installed.json').read_text(), '{"release":"installed","commit":"unchanged"}')
        self.assertEqual(set(self.fetches), set(repair.PATCHES))
        self.assertEqual(list(self.target.parent.glob('.tunebox-updater-repair-*')), [])
        backups = list(self.base.glob('updater-repair-backup-*'))
        self.assertEqual(len(backups), 1)
        self.assertEqual(backups[0].stat().st_mode & 0o777, 0o700)
        self.assertEqual((backups[0]/'update.mjs').read_bytes(), self.old['update.mjs'])
        self.assertTrue(any('No GUI install' in m or 'no GUI install' in m for m in self.messages))

    def test_repeated_repair_is_a_read_only_no_op(self):
        self.apply()
        self.apply(fetch=lambda *_: self.fail('No second download'))
        self.assertEqual(len(list(self.base.glob('updater-repair-backup-*'))), 1)
        self.assertIn('already installed', self.messages[-1])

    def test_bad_download_never_changes_a_live_file(self):
        with self.assertRaisesRegex(ValueError, 'checksum mismatch'):
            self.apply(fetch=lambda c, n: b'broken' if n == 'appliance.mjs' else self.fetch(c, n))
        self.unchanged()
        self.assertEqual(list(self.base.iterdir()), [])

    def test_tampered_old_file_is_not_accepted_by_rewriting_its_inventory(self):
        (self.target/'local-http.mjs').write_text('export const altered=true;')
        self.inventory()
        with self.assertRaisesRegex(ValueError, 'differs from the installed release'):
            self.apply()
        self.assertEqual(self.fetches, [])

    def test_symlinks_and_unfamiliar_inventory_entries_are_refused(self):
        original = self.target/'policy.mjs'
        original.unlink()
        original.symlink_to(self.target/'post-update.mjs')
        with self.assertRaisesRegex(ValueError, 'Untrusted recovery file'):
            self.apply()
        original.unlink()
        original.write_bytes(self.old['policy.mjs'])
        with (self.target/'updater.sha256').open('a') as stream:
            stream.write('a'*64+'  /unfamiliar\n')
        with self.assertRaisesRegex(ValueError, 'inventory is invalid'):
            self.apply()
        self.assertEqual(self.fetches, [])

    def test_active_update_and_pending_requests_prevent_all_downloads(self):
        with self.assertRaisesRegex(ValueError, 'busy'):
            self.apply(run=lambda _: 'activating\n')
        for name in ('request.json', 'pending.json'):
            path = self.base/name
            path.write_text('{}')
            with self.assertRaisesRegex(ValueError, 'pending'):
                self.apply()
            self.assertTrue(path.exists())
            path.unlink()
        self.assertEqual(self.fetches, [])
        self.unchanged()

    def test_an_update_requested_during_download_prevents_publication(self):
        def fetch(commit, name):
            if name == 'policy.mjs':
                (self.base/'request.json').write_text('{}')
            return self.fetch(commit, name)
        with self.assertRaisesRegex(ValueError, 'pending'):
            self.apply(fetch=fetch)
        self.unchanged()
        self.assertTrue((self.base/'request.json').exists())

    def test_partial_publisher_failure_restores_and_verifies_the_old_updater(self):
        def run(args):
            if args[0] == '/usr/bin/python3' and str(self.target) in args and args[3].startswith(str(self.target.parent/'.tunebox-updater-repair-')):
                (self.target/'update.mjs').write_bytes(self.payload['update.mjs'])
                raise RuntimeError('Simulated write failure')
            return self.command(args)
        with self.assertRaisesRegex(RuntimeError, 'previous updater was restored'):
            self.apply(run=run)
        self.unchanged()
        self.command(['/usr/bin/sha256sum', '--strict', '--check', '--quiet', str(self.target/'updater.sha256')])

    def test_a_failed_final_inventory_check_also_restores_the_previous_files(self):
        failed = False
        def run(args):
            nonlocal failed
            if args[0] == '/usr/bin/sha256sum' and (self.target/'update.mjs').read_bytes() == self.payload['update.mjs'] and not failed:
                failed = True
                raise RuntimeError('Simulated readback failure')
            return self.command(args)
        with self.assertRaisesRegex(RuntimeError, 'previous updater was restored'):
            self.apply(run=run)
        self.unchanged()


if __name__ == '__main__':
    unittest.main()
