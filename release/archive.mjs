import { isDeepStrictEqual } from 'node:util';
import { requireSafe } from './tree.mjs';
import { gunzipSync } from 'node:zlib';
import { inspect, safePath } from './safety.mjs';

// Deliberately accept only the regular, short-name ustar records emitted by
// the pinned packer. No extraction, link resolution or extended headers.
export function unpack(bytes) {
  const tar = gunzipSync(bytes, { maxOutputLength: 16 * 1024 * 1024 });
  const files = new Map();
  let offset = 0;
  while (tar[offset]) {
    const header = tar.subarray(offset, offset + 512);
    const end = header.indexOf(0);
    const path = header.toString('utf8', 0, end);
    const size = header.toString('latin1', 124, 135);
    const checksum = header.reduce((sum, byte, i) => sum + (i >= 148 && i < 156 ? 32 : byte), 0);
    if (end >= 100 || !path.startsWith('package/') || !safePath(path) || files.has(path.slice(8)) ||
        header.subarray(end, 100).some(Boolean) || header.toString('latin1', 100, 108) !== (path === 'package/check.mjs' ? '0000755\0' : '0000644\0') ||
        !/^[0-7]{11}$/.test(size) || header[135] !== 0 || header[156] !== 48 ||
        header.toString('latin1', 148, 156) !== checksum.toString(8).padStart(7, '0') + '\0' ||
        header.subarray(157, 257).some(Boolean) || header.toString('latin1', 257, 265) !== 'ustar\x0000' ||
        header.subarray(265).some(Boolean)) throw Error('Invalid tar member');
    offset += 512;
    const stop = offset + parseInt(size, 8);
    files.set(path.slice(8), tar.subarray(offset, stop));
    offset = Math.ceil(stop / 512) * 512;
    if (tar.subarray(stop, offset).some(Boolean)) throw Error('Invalid padding');
  }
  if (!files.size || tar.length !== offset + 1024 || tar.subarray(offset).some(Boolean)) throw Error('Invalid tar end');
  return files;
}

export function verifyPack(files, list, source) {
  requireSafe(isDeepStrictEqual([...files.keys()].sort(), list));
  for (const [path, data] of files) {
    inspect(path);
    inspect(data);
    if (path === 'package.json') requireSafe(isDeepStrictEqual(JSON.parse(data), JSON.parse(source(path))));
    else requireSafe(data.equals(source(path)));
  }
}
