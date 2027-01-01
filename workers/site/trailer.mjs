export const trailerPaths = [
  '/joelbot/steam-preview/trailer-17.mp4',
  '/playground/steam-preview/trailer-17.mp4'
];
export const trailerDir = '/_trailer-17';
export const partSize = 16 * 1024 * 1024;

const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
function validMovie({ size, sha256, parts }) {
  return Number.isSafeInteger(size) && size > 0 && digest(sha256) && Array.isArray(parts) &&
    parts.every(p => digest(p.sha256) && Number.isInteger(p.size) && p.size > 0 && p.size <= partSize) &&
    parts.reduce((total, p) => total + p.size, 0) === size;
}

// Inclusive byte positions. Clamp overlong ends and suffixes, never round a
// large first position into the file. Multipart requests are unsupported.
function byteRange(value, size) {
  const m = /^bytes=(\d*)-(\d*)$/i.exec(value);
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
  return start <= end ? { start, end } : null;
}

function* slices(parts, { start, end }) {
  let offset = 0;
  for (const part of parts) {
    if (offset > end) break;
    if (offset + part.size > start) {
      yield { ...part, first: Math.max(0, start - offset), last: Math.min(part.size - 1, end - offset) };
    }
    offset += part.size;
  }
}

async function openSlice(fetchAsset, { sha256, size, first, last }) {
  const partial = first !== 0 || last !== size - 1;
  const response = await fetchAsset(sha256 + '.bin', partial ? { Range: `bytes=${first}-${last}` } : {});
  const ranged = response.status === 206;
  const length = response.headers.get('Content-Length');
  const count = last - first + 1;
  if (!response.body || (ranged
      ? response.headers.get('Content-Range') !== `bytes ${first}-${last}/${size}`
      : response.status !== 200) ||
      (length !== null && Number(length) !== (ranged ? count : size))) {
    await response.body?.cancel();
    throw Error('Invalid trailer part');
  }
  return { body: response.body, skip: ranged ? 0 : first, count, direct: ranged || !partial };
}

// Some static bindings return 200 even for Range. Discard only the unwanted
// prefix, then stop the asset read as soon as the requested bytes are sent.
async function copySlice({ body, skip, count, direct }, writable) {
  if (direct) return body.pipeTo(writable, { preventClose: true });
  const reader = body.getReader();
  const writer = writable.getWriter();
  try {
    while (count > 0) {
      const { done, value } = await reader.read();
      if (done) throw Error('Truncated trailer part');
      const from = Math.min(skip, value.byteLength);
      skip -= from;
      const bytes = value.subarray(from, from + count);
      count -= bytes.length;
      if (bytes.length) await writer.write(bytes);
    }
  } finally {
    writer.releaseLock();
    await reader.cancel();
  }
}

async function sendParts(fetchAsset, rest, first, writable) {
  try {
    await copySlice(first, writable);
    for (const slice of rest) await copySlice(await openSlice(fetchAsset, slice), writable);
    await writable.close();
  } catch (error) {
    // The response has started. Fail the stream instead of returning a short movie.
    await writable.abort(error).catch(() => {});
  }
}

export async function serveTrailer(request, assets) {
  // Only fresh, same-site binding requests. Never forward cookies, validators
  // or the movie's Range to the manifest or use a URL supplied by the client.
  const fetchAsset = (file, headers) => assets.fetch(new Request(
    new URL(trailerDir + '/' + file, request.url), { headers }
  ));
  try {
    const manifest = await fetchAsset('manifest.json');
    if (manifest.status === 404) {
      await manifest.body?.cancel();
      return assets.fetch(request);
    }
    if (manifest.status !== 200) {
      await manifest.body?.cancel();
      throw Error('Trailer manifest unavailable');
    }
    const movie = await manifest.json();
    if (!validMovie(movie)) throw Error('Invalid trailer manifest');

    const { size, sha256, parts } = movie;
    const etag = '"' + sha256 + '"';
    const headers = {
      'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', ETag: etag,
      'Cache-Control': 'public, max-age=0, must-revalidate, no-transform'
    };
    const validator = request.headers.get('If-Range');
    const partial = request.method === 'GET' && request.headers.has('Range') &&
      (validator === null || validator === etag);
    const range = partial ? byteRange(request.headers.get('Range'), size) : { start: 0, end: size - 1 };
    if (!range) {
      return new Response(null, { status: 416, headers: {
        ...headers, 'Content-Range': 'bytes */' + size, 'Content-Length': '0'
      } });
    }
    const { start, end } = range;
    const length = end - start + 1;
    headers['Content-Length'] = String(length);
    if (partial) headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    if (request.method === 'HEAD') return new Response(null, { headers });

    const rest = slices(parts, range);
    const first = await openSlice(fetchAsset, rest.next().value);
    // Workers derives Content-Length from the stream itself for streamed bodies.
    const { readable, writable } = new FixedLengthStream(length);
    void sendParts(fetchAsset, rest, first, writable);
    return new Response(readable, { status: partial ? 206 : 200, headers });
  } catch {
    return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
  }
}
