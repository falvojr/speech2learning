import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkInSync } from '../tools/publish.mjs';

// Garante que o que está publicado em docs/player/v2-preview é o que está em src/.
// Se falhar, rode "npm run publish:preview" e inclua o resultado no commit.
test('a prévia publicada em docs/player/v2-preview está em dia com src/', () => {
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const outDir = fileURLToPath(new URL('../../../docs/player/v2-preview', import.meta.url));
  const { ok, problems } = checkInSync({ outDir, version });
  assert.ok(ok, problems.join('\n'));
});
