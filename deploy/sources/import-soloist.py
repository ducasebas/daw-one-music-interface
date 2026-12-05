"""Import only the owner's downloaded ARM64 executable. Never run it as root."""
import gzip
import hashlib
import io
import os
from pathlib import Path
import struct
import sys
import tarfile

LIMIT = 64 * 1024 * 1024

def import_binary(archive, expected, destination):
    fd = os.open(archive, os.O_RDONLY | os.O_NOFOLLOW)
    with os.fdopen(fd, 'rb') as raw:
        if os.fstat(raw.fileno()).st_size > LIMIT:
            raise ValueError('Spotify archive is too large')
        if hashlib.file_digest(raw, 'sha256').hexdigest() != expected:
            raise ValueError('Spotify archive checksum changed')
        raw.seek(0)
        class Limited(io.RawIOBase):
            count = 0
            def read(self, size=-1):
                data = decoded.read(min(size if size >= 0 else LIMIT, LIMIT))
                self.count += len(data)
                if self.count > 128 * 1024 * 1024:
                    raise ValueError('Spotify archive expands too far')
                return data
        with gzip.GzipFile(fileobj=raw) as decoded:
            with tarfile.open(fileobj=Limited(), mode='r|') as tar:
                found = False
                for index, member in enumerate(tar):
                    if index > 64:
                        raise ValueError('Too many Spotify archive entries')
                    if Path(member.name).name != 'soloist':
                        continue
                    if found or not member.isfile() or member.size < 64 or member.size > LIMIT:
                        raise ValueError('Invalid Spotify executable')
                    found = True
                    stream = tar.extractfile(member)
                    header = stream.read(64)
                    if header[:6] != b'\x7fELF\x02\x01' or struct.unpack('<H', header[18:20])[0] != 183:
                        raise ValueError('Download the ARM64 Linux build for this Pi')
                    dest = Path(destination)
                    temporary = dest.with_suffix('.new')
                    temporary.unlink(missing_ok=True)
                    with temporary.open('xb') as out:
                        out.write(header)
                        while block := stream.read(65536):
                            out.write(block)
                        out.flush()
                        os.fsync(out.fileno())
                if not found:
                    raise ValueError('The archive contains no Spotify Soloist executable')
                temporary.chmod(0o755)
                os.replace(temporary, dest)

if __name__ == '__main__':
    import_binary(sys.argv[1], sys.argv[2], '/usr/local/lib/daw-one-spotify/soloist')
