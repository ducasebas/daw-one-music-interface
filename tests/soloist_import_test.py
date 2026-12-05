import gzip
import hashlib
import importlib.util
import io
from pathlib import Path
import struct
import tarfile
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('soloist_import', 'deploy/sources/import-soloist.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class SoloistImportTest(unittest.TestCase):
    def archive(self, root, entries):
        path = root / 'download.tar.gz'
        with tarfile.open(path, 'w:gz') as tar:
            for name, body, kind in entries:
                entry = tarfile.TarInfo(name)
                entry.type = kind
                entry.size = len(body)
                tar.addfile(entry, io.BytesIO(body))
        return path, hashlib.sha256(path.read_bytes()).hexdigest()

    def elf(self, arch=183):
        header = bytearray(128)
        header[:6] = b'\x7fELF\x02\x01'
        struct.pack_into('<H', header, 16, 3)
        struct.pack_into('<H', header, 18, arch)
        return bytes(header)

    def test_owner_archive_imports_only_the_arm64_executable(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            path, digest = self.archive(root, [('README', b'notice', tarfile.REGTYPE), ('./soloist', self.elf(), tarfile.REGTYPE)])
            target = root / 'installed'
            module.import_binary(path, digest, target)
            self.assertEqual(target.read_bytes(), self.elf())
            self.assertEqual(target.stat().st_mode & 0o777, 0o755)
            self.assertFalse((root / 'README').exists())

    def test_bad_digest_and_wrong_architecture_keep_previous_binary(self):
        for arch, wrong_hash in [(183, True), (62, False)]:
            with self.subTest(arch=arch), tempfile.TemporaryDirectory() as temp:
                root = Path(temp)
                target = root / 'installed'
                target.write_bytes(b'previous')
                path, digest = self.archive(root, [('soloist', self.elf(arch), tarfile.REGTYPE)])
                with self.assertRaises(ValueError):
                    module.import_binary(path, 'a' * 64 if wrong_hash else digest, target)
                self.assertEqual(target.read_bytes(), b'previous')

    def test_duplicate_or_link_cannot_replace_previous_binary(self):
        for entries in [[('soloist', self.elf(), tarfile.REGTYPE)] * 2, [('soloist', b'', tarfile.SYMTYPE)]]:
            with tempfile.TemporaryDirectory() as temp:
                root = Path(temp)
                target = root / 'installed'
                target.write_bytes(b'previous')
                path, digest = self.archive(root, entries)
                with self.assertRaises(ValueError):
                    module.import_binary(path, digest, target)
                self.assertEqual(target.read_bytes(), b'previous')

    def test_archive_symlink_is_never_followed(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            path, digest = self.archive(root, [('soloist', self.elf(), tarfile.REGTYPE)])
            link = root / 'link'
            link.symlink_to(path)
            with self.assertRaises(OSError):
                module.import_binary(link, digest, root / 'installed')

if __name__ == '__main__':
    unittest.main()
