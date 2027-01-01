// node --test workers/site/trailer.test.mjs (set TRAILER_SOURCE outside the full checkout)
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  constants, copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, openAsBlob,
  readFileSync, readdirSync, rmSync, statSync, unlinkSync, writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const paths = ['/joelbot/steam-preview/trailer-17.mp4', '/playground/steam-preview/trailer-17.mp4'];
const origin = 'https://joelmontgomery.graphics';
const size = 59207072;
const sha = '58038d345cb46a915262afdb43e3561a9271035b0bbcadcea35293227ee614e1';
const chunk = 16 * 1024 * 1024;
const manifest = '/_trailer-17/manifest.json';
const source = process.env.TRAILER_SOURCE || paths.map(p => root + p).find(existsSync);
const dir = mkdtempSync(join(tmpdir(), 'trailer-test-'));
const run = (cwd, command, ...args) => execFileSync(command, args, {
  cwd, encoding: 'utf8', stdio: 'pipe',
  env: { PATH: process.env.PATH, HOME: cwd, GIT_CONFIG_NOSYSTEM: '1',
    WORKERS_CI_BRANCH: 'test', WORKERS_CI_COMMIT_SHA: 'e'.repeat(40) }
});
const build = cwd => run(cwd, process.execPath, 'scripts/stamp-preview.mjs');
const request = (path, init) => new Request(origin + path, init);
let worker, original, movie;

// Native Fetch and Web Streams, with only the Workers fixed-length check emulated.
globalThis.FixedLengthStream = class extends TransformStream {
  constructor(length) {
    super({
      transform(bytes, controller) {
        length -= bytes.byteLength;
        assert.ok(length >= 0);
        controller.enqueue(bytes);
      },
      flush() { assert.equal(length, 0); }
    });
  }
};

function checkout(cwd) {
  for (const file of ['scripts/stamp-preview.mjs', 'scripts/pack-trailer.mjs',
    'workers/site/index.mjs', 'workers/site/trailer.mjs', '_trailer-17/.gitignore']) {
    mkdirSync(dirname(join(cwd, file)), { recursive: true });
    copyFileSync(join(root, file), join(cwd, file));
  }
  // The isolated snapshot omits these two unrelated imports.
  writeFileSync(cwd + '/workers/site/dashboard.mjs', 'export function dashboardPage(){ throw Error() }');
  writeFileSync(cwd + '/scripts/pack-joelbot-models.mjs',
    'export function packJoelbotModels(tree){ if(tree!=="joelbot") throw Error() }');
  run(cwd, 'git', 'init', '-q');
  writeFileSync(cwd + '/index.html', '<head></head>');
  run(cwd, 'git', 'add', 'index.html');
  for (const path of paths) mkdirSync(dirname(cwd + path), { recursive: true });
}

before(async () => {
  assert.ok(source, 'Provide the original trailer via TRAILER_SOURCE');
  original = await openAsBlob(resolve(source));
  checkout(dir);
  copyFileSync(source, dir + paths[0], constants.COPYFILE_FICLONE);
  linkSync(dir + paths[0], dir + paths[1]);
  build(dir);
  movie = JSON.parse(readFileSync(dir + manifest));
  worker = (await import(pathToFileURL(dir + '/workers/site/index.mjs'))).default;
});
after(() => rmSync(dir, { recursive: true, force: true }));

function binding({ ignoreRange = false, failPart = 0 } = {}) {
  const calls = [];
  const env = { ASSETS: { async fetch(req) {
    const url = new URL(req.url);
    const path = url.pathname;
    const range = req.headers.get('Range');
    calls.push({ path, range });
    assert.equal(url.origin, origin);
    assert.equal(url.search, '');
    assert.equal(req.method, 'GET');
    assert.deepEqual([...req.headers.keys()], range ? ['range'] : []);
    if (path === manifest) return new Response(readFileSync(dir + path));
    assert.match(path, /^\/_trailer-17\/[a-f0-9]{64}\.bin$/);
    if (calls.length - 1 === failPart) return new Response('missing', { status: 404 });
    const blob = await openAsBlob(dir + path);
    if (!range || ignoreRange) return new Response(blob, { headers: { 'Content-Length': String(blob.size) } });
    const [, a, b] = /^bytes=(\d+)-(\d+)$/.exec(range).map(Number);
    return new Response(blob.slice(a, b + 1), { status: 206,
      headers: { 'Content-Length': String(b - a + 1), 'Content-Range': `bytes ${a}-${b}/${blob.size}` } });
  } } };
  return { calls, fetch: (path, init) => worker.fetch(request(path + '?v=17', init), env) };
}

function check(response, status, length, range = null) {
  assert.equal(response.status, status);
  const h = name => response.headers.get(name);
  assert.equal(h('content-type'), 'video/mp4');
  assert.equal(h('accept-ranges'), 'bytes');
  assert.equal(h('etag'), '"' + sha + '"');
  assert.equal(h('content-length'), String(length));
  assert.equal(h('content-range'), range);
}

test('no source, mismatched mirrors, one source and equal mirrors through the real stamp command', () => {
  const scratch = join(dir, 'build-checks');
  checkout(scratch);
  const files = () => readdirSync(scratch + '/_trailer-17');
  build(scratch);
  assert.deepEqual(files(), ['.gitignore']);
  assert.match(readFileSync(scratch + '/index.html', 'utf8'), /data-branch="test"/);
  const [first, second] = paths.map(p => scratch + p);
  writeFileSync(first, 'abc');
  writeFileSync(second, 'abd');
  assert.throws(() => build(scratch), /Trailer mismatch/);
  assert.deepEqual(files(), ['.gitignore']);
  unlinkSync(first);
  build(scratch);
  assert.equal(JSON.parse(readFileSync(scratch + manifest)).size, 3);
  unlinkSync(second);
  build(scratch);
  assert.deepEqual(files(), ['.gitignore']);

  const output = dir + '/_trailer-17';
  assert.equal(movie.sha256, sha);
  assert.equal(movie.size, size);
  assert.deepEqual(movie.parts.map(p => p.size), [chunk, chunk, chunk, size - 3 * chunk]);
  assert.equal(readdirSync(output).length, 6);
  for (const part of movie.parts) {
    assert.equal(statSync(output + '/' + part.sha256 + '.bin').size, part.size);
  }
  assert.equal(run(dir, 'git', 'ls-files', '--others', '--exclude-standard', '_trailer-17'), '_trailer-17/.gitignore\n');
  const config = JSON.parse(readFileSync(root + 'wrangler.jsonc'));
  assert.deepEqual(config.assets.run_worker_first.filter(p => p.includes('trailer')), paths);
  assert.deepEqual(readFileSync(root + '.assetsignore', 'utf8').split('\n').filter(p => p.endsWith('.mp4')), paths);
});

test('both complete GETs stream the original hash in order with backpressure', async t => {
  for (const path of paths) {
    const { calls, fetch } = binding();
    const response = await fetch(path, { headers: { Cookie: 'private=1' } });
    check(response, 200, size);
    assert.equal(calls.length, 2);
    const hash = createHash('sha256');
    let total = 0;
    for await (const bytes of response.body) {
      assert.ok(calls.length <= 2 + Math.floor(total / chunk));
      total += bytes.length;
      hash.update(bytes);
    }
    assert.equal(total, size);
    const actual = hash.digest('hex');
    assert.equal(actual, sha);
    t.diagnostic(`${path} ${total} bytes SHA-256 ${actual}`);
    assert.deepEqual(calls.map(c => c.path), [manifest, ...movie.parts.map(p => '/_trailer-17/' + p.sha256 + '.bin')]);
  }
});

test('exact seek bytes with 206 assets and with 200 assets that ignore Range', async () => {
  for (const ignoreRange of [false, true]) {
    for (const [range, start, end] of [
      ['bytes=0-0', 0, 0],
      [`bytes=${chunk - 37}-${chunk + 1881}`, chunk - 37, chunk + 1881],
      ['bytes=37458021-37492766', 37458021, 37492766],
      ['bytes=-4097', size - 4097, size - 1],
      ['bytes=59207000-', 59207000, size - 1],
      ['bytes=59207050-99999999999999999999', 59207050, size - 1]
    ]) {
      const { calls, fetch } = binding({ ignoreRange });
      const response = await fetch(paths[1], { headers: { Range: range, 'If-Range': '"' + sha + '"' } });
      check(response, 206, end - start + 1, `bytes ${start}-${end}/${size}`);
      assert.deepEqual(await response.bytes(), new Uint8Array(await original.slice(start, end + 1).arrayBuffer()));
      assert.equal(calls.length, 2 + Math.floor(end / chunk) - Math.floor(start / chunk));
    }
  }
});

test('HEAD and rejected ranges never read media bytes', async () => {
  const { calls, fetch } = binding();
  for (const headers of [{}, { Range: 'bytes=1-2' }]) {
    const head = await fetch(paths[0], { method: 'HEAD', headers });
    check(head, 200, size);
    assert.equal(head.body, null);
  }
  for (const range of ['bytes=-0', 'bytes=5-1', 'bytes=59207072-', 'bytes=-', 'items=1-2', 'bytes=0-1,3-4']) {
    const response = await fetch(paths[1], { headers: { Range: range } });
    check(response, 416, 0, 'bytes */' + size);
    assert.equal(response.body, null);
  }
  assert.ok(calls.every(call => call.path === manifest));
});

test('missing first or later parts fail closed and cancellation stops further reads', async () => {
  const first = await binding({ failPart: 1 }).fetch(paths[0]);
  assert.equal(first.status, 502);
  const later = await binding({ failPart: 2 }).fetch(paths[0], {
    headers: { Range: `bytes=${chunk - 1}-${chunk}` }
  });
  await assert.rejects(later.arrayBuffer(), /Invalid trailer part/);
  const { calls, fetch } = binding();
  const response = await fetch(paths[1], { headers: { Range: 'bytes=1-2', 'If-Range': '"old"' } });
  check(response, 200, size);
  await response.body.cancel();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(calls.length, 2);
});

test('production pass-through, absent manifest and unchanged admin gate', async () => {
  const calls = [];
  const env = { ASSETS: { fetch(req) {
    calls.push(req);
    return new Response(null, { status: 404 });
  } } };
  for (const req of [request('/'), request(paths[0] + '/'), request('/other/steam-preview/trailer-17.mp4'),
    request(paths[1], { method: 'POST' })]) {
    assert.equal((await worker.fetch(req, env)).status, 404);
    assert.equal(calls.length, 1);
    assert.equal(calls.shift(), req);
  }
  const req = request(paths[0]);
  assert.equal((await worker.fetch(req, env)).status, 404);
  assert.equal(calls.shift().url, origin + manifest);
  assert.equal(calls.shift(), req);
  assert.equal((await worker.fetch(request('/tools/admin/'), env)).status, 303);
  const status = await worker.fetch(request('/api/admin/status'), env);
  assert.deepEqual(await status.json(), { authenticated: false, configured: false, preview: false });
  assert.equal(calls.length, 0);
});
