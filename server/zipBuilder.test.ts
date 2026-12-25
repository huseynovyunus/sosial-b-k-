import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { buildZipBuffer, crc32 } from './zipBuilder';

test('buildZipBuffer produces valid PKZIP entries with matching CRC32 and DEFLATE payload', () => {
  const sampleText = 'AzMedia Şəbəkəsi — Vahid Mənbəli CMS Layihəsi\n'.repeat(10);
  const raw = Buffer.from(sampleText, 'utf-8');
  const zip = buildZipBuffer([
    { name: 'src/hello.txt', data: raw, mtime: new Date('2026-11-30T10:00:00Z') },
    { name: 'empty.txt', data: Buffer.alloc(0) },
  ]);

  // Verify local header signature PK\x03\x04
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  // Verify End of Central Directory signature PK\x05\x06 at the tail
  assert.equal(zip.readUInt32LE(zip.length - 22), 0x06054b50);
  // Verify entry count = 2
  assert.equal(zip.readUInt16LE(zip.length - 12), 2);

  // Decompress first entry payload and compare byte-for-byte
  const method = zip.readUInt16LE(8);
  const storedCrc = zip.readUInt32LE(14);
  const compSize = zip.readUInt32LE(18);
  const nameLen = zip.readUInt16LE(26);
  assert.equal(storedCrc, crc32(raw));
  const payload = zip.subarray(30 + nameLen, 30 + nameLen + compSize);
  const inflated = method === 8 ? zlib.inflateRawSync(payload) : payload;
  assert.equal(inflated.toString('utf-8'), sampleText);
});
