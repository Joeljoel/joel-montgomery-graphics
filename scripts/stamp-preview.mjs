import { packJoelbotModels } from './pack-joelbot-models.mjs';
import { packTrailer, removeOldTrailer, trailerSources } from './pack-trailer.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const { WORKERS_CI_BRANCH: branch, WORKERS_CI_COMMIT_SHA: sha } = process.env;
const marker = /<!-- preview-build:start -->[\s\S]*?<!-- preview-build:end -->/g;
const escape = value => value.replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

let stamp = '';
if (branch && branch !== 'master') {
  if (!/^[a-f0-9]{40}$/i.test(sha ?? '')) throw Error('Missing or invalid preview commit');
  stamp = '<!-- preview-build:start --><script defer src="/js/preview-build.js" data-branch="' +
    escape(branch) + '" data-commit="' + sha + '" data-built="' + new Date().toISOString() +
    '"></script><!-- preview-build:end -->';
}

const files = execFileSync('git', ['ls-files', '-z', '*.html'], { encoding: 'utf8' });
for (const file of files.split('\0').filter(Boolean)) {
  const original = readFileSync(file, 'utf8');
  const html = original.replace(marker, '');
  const result = stamp ? html.replace(/<\/head\s*>/i, match => stamp + match) : html;
  if (result !== original) writeFileSync(file, result);
}

// Only the public game model directory, if present in this branch.
packJoelbotModels('joelbot');

const sources = trailerSources();
if (sources.length) await packTrailer(sources);
else removeOldTrailer();
