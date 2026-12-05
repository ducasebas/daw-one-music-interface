import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('music_player', 'deploy/sources/music-player.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class MusicPlayerServerTest(unittest.TestCase):
    def arguments(self):
        return ['/usr/bin/squeezelite', '-m', '02:11:22:33:44:55', '-o', 'plughw:CARD=LouderRaspberry,DEV=0', '-r', '44100-96000', '-v', '-a', '80:4::', '-s', 'old.local']

    def test_only_server_changes_and_existing_sound_and_identity_are_retained(self):
        args = self.arguments()
        result = module.player_arguments(args, '127.0.0.1')
        self.assertEqual(result[:-2], args[:-2])
        self.assertEqual(result[-2:], ['-s', '127.0.0.1'])
        for bad in ['http://server.local', 'host;reboot', '--help', 'server\n.local']:
            with self.assertRaises(ValueError):
                module.player_arguments(args, bad)

    def test_wrong_output_and_incomplete_server_are_rejected(self):
        args = self.arguments()
        args[args.index('-o') + 1] = 'plughw:CARD=Headphones,DEV=0'
        with self.assertRaises(ValueError):
            module.player_arguments(args, '127.0.0.1')
        with self.assertRaises(ValueError):
            module.player_arguments(self.arguments()[:-1], '127.0.0.1')

    def query(self, args, **kwargs):
        if args[0] == 'busctl':
            vector = ['/usr/bin/squeezelite', self.arguments(), [], 0, 0, 0, 0, 0, 0, 0]
            return json.dumps({'type': 'a(sasasttttuii)', 'data': [[vector]]})
        return 'active\n'

    def test_success_confirms_service_and_clears_the_recovery_journal(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            override, journal = root / 'override.conf', root / 'journal.json'
            calls = []
            result = module.reconnect('127.0.0.1', query=self.query, run=lambda args, **kwargs: calls.append(args), override=override, journal=journal)
            self.assertEqual(result['playerId'], '02:11:22:33:44:55')
            self.assertIn('127.0.0.1', override.read_text())
            self.assertIn('44100-96000', override.read_text())
            self.assertFalse(journal.exists())
            self.assertEqual(calls[-1], ['systemctl', 'restart', 'tunebox-player.service'])

    def test_failed_restart_restores_exact_previous_override(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            override, journal = root / 'override.conf', root / 'journal.json'
            override.write_bytes(b'previous configuration\n')
            def fail_restart(args, **kwargs):
                if 'restart' in args:
                    raise ValueError('restart failed')
            with self.assertRaisesRegex(ValueError, 'previous configuration was restored'):
                module.reconnect('127.0.0.1', query=self.query, run=fail_restart, override=override, journal=journal)
            self.assertEqual(override.read_bytes(), b'previous configuration\n')
            self.assertFalse(journal.exists())

if __name__ == '__main__':
    unittest.main()
