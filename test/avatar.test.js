import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPrompt, COLORS, DEFAULT_AVATAR, normalizeAvatar, PRESETS } from '../src/avatar.js';
import { renderAvatar } from '../src/render.js';

test('Japanese chat instruction updates multiple independent traits', () => {
  const { avatar, changes } = applyPrompt(DEFAULT_AVATAR, '髪をピンクのツインテールにして、猫耳を付けて、笑顔にして');
  assert.equal(avatar.hairStyle, 'twintail');
  assert.equal(avatar.hairColor, COLORS.pink);
  assert.equal(avatar.catEars, true);
  assert.equal(avatar.expression, 'smile');
  assert.ok(changes.includes('hairStyle'));
});

test('assigns colors to hair and eyes separately', () => {
  const { avatar } = applyPrompt(DEFAULT_AVATAR, '髪は紫で、目は赤にして');
  assert.equal(avatar.hairColor, COLORS.violet);
  assert.equal(avatar.eyeColor, COLORS.red);
});

test('understands color before the target', () => {
  const { avatar } = applyPrompt(DEFAULT_AVATAR, '青い目で、黒い髪にして');
  assert.equal(avatar.eyeColor, COLORS.blue);
  assert.equal(avatar.hairColor, COLORS.black);
});

test('accepts English hints', () => {
  const { avatar } = applyPrompt(DEFAULT_AVATAR, 'short hair, green eyes, jacket, wink');
  assert.equal(avatar.hairStyle, 'short');
  assert.equal(avatar.hairColor, DEFAULT_AVATAR.hairColor);
  assert.equal(avatar.eyeColor, COLORS.green);
  assert.equal(avatar.outfit, 'jacket');
  assert.equal(avatar.expression, 'wink');
});

test('removes an accessory without removing an adjacent addition', () => {
  const { avatar } = applyPrompt({ ...DEFAULT_AVATAR, glasses: true }, 'メガネを外して、猫耳を付けて');
  assert.equal(avatar.glasses, false);
  assert.equal(avatar.catEars, true);
});

test('sets name, skin and transparent background', () => {
  const { avatar } = applyPrompt(DEFAULT_AVATAR, '名前はルナにして、褐色肌で背景を透過にして');
  assert.equal(avatar.name, 'ルナ');
  assert.equal(avatar.skinTone, '#a66b55');
  assert.equal(avatar.background, 'transparent');
});

test('unknown commands do not pretend changes were made', () => {
  const result = applyPrompt(DEFAULT_AVATAR, '空を飛んで');
  assert.deepEqual(result.changes, []);
  assert.match(result.reply, /まだ自動認識できません/);
});

test('normalization rejects unwanted fields and invalid color values', () => {
  const avatar = normalizeAvatar({ ...DEFAULT_AVATAR, hairColor: 'url(javascript:alert(1))', hairStyle: 'invalid', name: '<img src=x onerror=1>', unknown: true });
  assert.equal(avatar.hairColor, DEFAULT_AVATAR.hairColor);
  assert.equal(avatar.hairStyle, DEFAULT_AVATAR.hairStyle);
  assert.equal('unknown' in avatar, false);
  assert.equal(avatar.name, '<img src=x onerror=1>'); // UI uses textContent, not HTML.
});

test('SVG export is self-contained and has no background in transparent mode', () => {
  const svg = renderAvatar({ ...PRESETS.momo, background: 'transparent' });
  assert.match(svg, /<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  assert.match(svg, /#f38fbd/);
  assert.doesNotMatch(svg, /<rect width="440" height="560" fill="url\(#bg\)"/);
  assert.doesNotMatch(svg, /<script/);
});

test('rendering every preset returns distinct SVG portraits', () => {
  const pictures = Object.values(PRESETS).map(renderAvatar);
  assert.equal(new Set(pictures).size, 3);
  assert.ok(pictures.every(svg => svg.includes('width="440" height="560"')));
});
