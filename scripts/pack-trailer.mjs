import { createHash } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { partSize, trailerDir, trailerPaths } from '../workers/site/trailer.mjs';

const dir = trailerDir.slice(1);
const manifest = dir + '/manifest.json';
export const trailerSources = () => trailerPaths.map(path => path.slice(1)).filter(existsSync);

// A local rebuild can switch branches or replace the movie. Only prune our own outputs.
function prune(keep) {
  for (const name of readdirSync(dir)) {
    if (/^[a-f0-9]{64}\.bin$/.test(name) && !keep.has(name)) unlinkSync(dir + '/' + name);
  }
}

export function removeOldTrailer() {
  if (!existsSync(manifest)) return;
  unlinkSync(manifest);
  prune(new Set());
}

async function scan(file, emit) {
  const hash = createHash('sha256');
  let size = 0;
  for await (const bytes of createReadStream(file, { highWaterMark: partSize })) {
    hash.update(bytes);
    size += bytes.length;
    emit?.(bytes);
  }
  if (!size) throw Error('Empty trailer: ' + file);
  return { size, sha256: hash.digest('hex') };
}

export async function packTrailer([source, mirror]) {
  // Reject divergent trees before publishing even one new static file.
  const other = mirror && await scan(mirror);
  if (other && other.sha256 !== (await scan(source)).sha256) {
    throw Error('Trailer mismatch: ' + source + ' and ' + mirror);
  }
  const parts = [];
  mkdirSync(dir, { recursive: true });
  const movie = await scan(source, bytes => {
    if (bytes.length > partSize) throw Error('Oversized trailer part');
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    writeFileSync(dir + '/' + sha256 + '.bin', bytes);
    parts.push({ size: bytes.length, sha256 });
  });
  if (other && (other.size !== movie.size || other.sha256 !== movie.sha256)) {
    throw Error('Trailer changed during packaging');
  }
  writeFileSync(manifest, JSON.stringify({ ...movie, parts }) + '\n');
  prune(new Set(parts.map(part => part.sha256 + '.bin')));
}
