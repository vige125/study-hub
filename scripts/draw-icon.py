"""Draw the Study Hub Mac icon using only Python's standard library."""
import struct
import zlib
from pathlib import Path


def inside(x, y, left, top, width, height, radius):
    if not (left <= x < left + width and top <= y < top + height):
        return False
    dx = max(left + radius - x, 0, x - (left + width - radius))
    dy = max(top + radius - y, 0, y - (top + height - radius))
    return dx * dx + dy * dy <= radius * radius


def pixel(x, y):
    if not inside(x, y, 32, 32, 960, 960, 210):
        return (0, 0, 0, 0)
    color = (49, 93, 71, 255)
    if inside(x, y, 193, 240, 638, 578, 42):
        color = (35, 67, 49, 255)
    if inside(x, y, 181, 198, 662, 578, 42):
        color = (247, 241, 223, 255)
        if 505 <= x <= 519 and 220 <= y <= 752:
            color = (151, 174, 145, 255)
        if (235 <= x <= 465 or 553 <= x <= 783) and 265 <= y <= 690:
            if (y - 265) % 75 < 11:
                color = (151, 174, 145, 255)
        if 692 <= x <= 747 and 198 <= y <= 334:
            color = (189, 120, 94, 255)
    return color


def png(size):
    def chunk(kind, content):
        return struct.pack('>I', len(content)) + kind + content + struct.pack('>I', zlib.crc32(kind + content) & 0xffffffff)
    rows = bytearray()
    for y in range(size):
        rows.append(0)
        for x in range(size):
            rows.extend(pixel((x + .5) * 1024 / size, (y + .5) * 1024 / size))
    header = struct.pack('>IIBBBBB', size, size, 8, 6, 0, 0, 0)
    return b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', header) + chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b'')


parts = []
for kind, size in [(b'icp4',16),(b'icp5',32),(b'ic07',128),(b'ic08',256),(b'ic09',512),(b'ic10',1024)]:
    image = png(size)
    parts.append(kind + struct.pack('>I', len(image) + 8) + image)
body = b''.join(parts)
target = Path(__file__).resolve().parent.parent / 'assets' / 'StudyHub.icns'
target.parent.mkdir(exist_ok=True)
target.write_bytes(b'icns' + struct.pack('>I', len(body) + 8) + body)
print(target)
