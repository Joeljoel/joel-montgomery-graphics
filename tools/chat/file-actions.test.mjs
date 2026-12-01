import test from 'node:test';
import assert from 'node:assert/strict';
import { formats, localPlan, normalisePlan } from './file-actions.mjs';

test('PDF instructions carry only valid utility settings', () => {
  assert.deepEqual(localPlan('Lay up 3x2 with 4mm bleed', formats.pdf),
    {action:'layup', columns:3, rows:2, bleedMm:4});
  assert.deepEqual(localPlan('Set bleed to 0 mm without crop marks', formats.pdf),
    {action:'bleed', bleedMm:0, marks:false});
  assert.deepEqual(normalisePlan({action:'layup', rows:200, columns:1.4, bleedMm:-3}, formats.pdf),
    {action:'layup'});
});

test('ambiguous and incompatible actions stay unselected', () => {
  assert.deepEqual(localPlan('convert this', formats.svg), {});
  assert.deepEqual(normalisePlan({action:'qr'}, formats.pdf), {});
  assert.deepEqual(localPlan('repeat the middle with fixed endcaps', formats.svg), {action:'stretch-repeat'});
  assert.deepEqual(localPlan('stretch vertically in both directions', formats.svg), {action:'stretchable', direction:'both'});
});
