import test from 'node:test';
import assert from 'node:assert/strict';
import { findCuratedUniversalVisual, matchBuiltinVisualLab } from './visualSearch';

test('matchBuiltinVisualLab resolves existing interactive simulations accurately', () => {
  assert.equal(matchBuiltinVisualLab('Binary search'), 'binary-search');
  assert.equal(matchBuiltinVisualLab('Gradient descent optimizer'), 'gradient');
  assert.equal(matchBuiltinVisualLab('2D Matrix transformations'), 'matrix');
  assert.equal(matchBuiltinVisualLab('Human heart circulation'), null);
});

test('findCuratedUniversalVisual provides structured visuals for key multi-domain topics', () => {
  const reg = findCuratedUniversalVisual('Linear regression');
  assert.ok(reg);
  assert.equal(reg.visualSpec.type, 'graph');

  const deploy = findCuratedUniversalVisual('How deployment works');
  assert.ok(deploy);
  assert.equal(deploy.visualSpec.type, 'architecture');
  assert.ok((deploy.visualSpec.nodes?.length || 0) >= 4);

  const norm = findCuratedUniversalVisual('Database normalization');
  assert.ok(norm);
  assert.equal(norm.visualSpec.type, 'flow');

  const os = findCuratedUniversalVisual('OS process scheduling');
  assert.ok(os);
  assert.equal(os.visualSpec.layoutDirection, 'circular');

  const aiRoles = findCuratedUniversalVisual('AI Engineer vs AI Research Scientist');
  assert.ok(aiRoles);
  assert.equal(aiRoles.visualSpec.type, 'comparison');
  assert.ok((aiRoles.visualSpec.comparison?.columns?.length || 0) >= 3);

  const trig = findCuratedUniversalVisual('Trigonometry');
  assert.ok(trig);
  assert.equal(trig.visualSpec.type, 'graph');
});

