import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeRig, DEFAULT_RIG, microphoneToMouth, applyRig } from '../src/rig.js';
import { renderAvatar } from '../src/render.js';
import { DEFAULT_AVATAR } from '../src/avatar.js';

test('Cubism-standard rig defaults are stable', () => {
  assert.equal(DEFAULT_RIG.ParamAngleX, 0);
  assert.equal(DEFAULT_RIG.ParamEyeLOpen, 1);
  assert.equal(DEFAULT_RIG.ParamMouthOpenY, 0);
});

test('rig validation clamps values, removes unknown IDs and ignores NaN', () => {
  const rig = normalizeRig({ ParamAngleX: 300, ParamEyeROpen: -9, ParamMouthOpenY: NaN, ParamInjected: 999 });
  assert.equal(rig.ParamAngleX, 30);
  assert.equal(rig.ParamEyeROpen, 0);
  assert.equal(rig.ParamMouthOpenY, 0);
  assert.equal('ParamInjected' in rig, false);
});

test('microphone input is gated and clamped', () => {
  assert.equal(microphoneToMouth(0.01), 0);
  assert.equal(microphoneToMouth(-10), 0);
  assert.ok(microphoneToMouth(0.07) > 0);
  assert.equal(microphoneToMouth(7), 1);
});

test('SVG exposes independently addressable rig parts', () => {
  const markup = renderAvatar(DEFAULT_AVATAR);
  assert.match(markup, /data-rig="head-back"/);
  assert.match(markup, /data-rig="head-front"/);
  assert.match(markup, /data-rig="body"/);
  assert.match(markup, /data-eye="left"/);
  assert.match(markup, /data-eye="right"/);
});

test('rig driver transforms heads, eyes and mouth independently', () => {
  const nodes = Object.fromEntries(['back', 'front', 'body', 'left', 'right', 'closed', 'open'].map(key => [key, { style: {} }]));
  const svg = {
    querySelectorAll(selector) {
      if (selector.includes('head-back')) return [nodes.back, nodes.front];
      if (selector === '.mouth-open') return [nodes.open];
      return [];
    },
    querySelector(selector) {
      if (selector.includes('body')) return nodes.body;
      if (selector.includes('left')) return nodes.left;
      if (selector.includes('right')) return nodes.right;
      if (selector.includes('closed')) return nodes.closed;
      return null;
    },
  };
  applyRig(svg, { ParamAngleX: 30, ParamAngleZ: 20, ParamEyeLOpen: 0.2, ParamMouthOpenY: 0.8 });
  assert.match(nodes.front.style.transform, /translate\(11\.00px/);
  assert.equal(nodes.back.style.transform, nodes.front.style.transform);
  assert.equal(nodes.left.style.transform, 'scaleY(0.200)');
  assert.equal(nodes.closed.style.display, 'none');
  assert.equal(nodes.open.style.display, 'inline');
});
