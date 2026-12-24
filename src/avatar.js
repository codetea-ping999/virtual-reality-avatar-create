export const COLORS = Object.freeze({
  violet: '#9284ff', pink: '#f38fbd', blue: '#64b6ff', red: '#f47180',
  green: '#75c9a5', black: '#30354b', brown: '#8f665b', white: '#e8e9ff',
  blonde: '#eac583', amber: '#f3b05b', teal: '#68cfcb', navy: '#515eaa',
});

export const OPTIONS = Object.freeze({
  hairStyle: ['long', 'bob', 'short', 'twintail', 'ponytail'],
  expression: ['smile', 'calm', 'wink', 'surprised'],
  outfit: ['hoodie', 'jacket', 'uniform', 'turtleneck'],
  background: ['nebula', 'sunset', 'mint', 'transparent'],
});

export const LABELS = Object.freeze({
  long: 'ロング', bob: 'ボブ', short: 'ショート', twintail: 'ツインテール',
  ponytail: 'ポニーテール', smile: 'スマイル', calm: 'クール', wink: 'ウィンク',
  surprised: 'びっくり', hoodie: 'パーカー', jacket: 'ジャケット',
  uniform: '制服', turtleneck: 'タートルネック', nebula: 'ネビュラ',
  sunset: 'サンセット', mint: 'ミント', transparent: '透過',
});

export const DEFAULT_AVATAR = Object.freeze({
  name: 'LUNA', hairStyle: 'long', hairColor: COLORS.violet,
  eyeColor: COLORS.blue, skinTone: '#f7cfbf', outfit: 'hoodie',
  outfitColor: COLORS.violet, expression: 'smile', background: 'nebula',
  glasses: false, catEars: false, headset: true, ribbon: false,
});

export const PRESETS = Object.freeze({
  luna: { ...DEFAULT_AVATAR },
  sora: { ...DEFAULT_AVATAR, name: 'SORA', hairStyle: 'short', hairColor: COLORS.blue, eyeColor: COLORS.teal, outfit: 'jacket', outfitColor: COLORS.navy, expression: 'calm', headset: false, background: 'mint' },
  momo: { ...DEFAULT_AVATAR, name: 'MOMO', hairStyle: 'twintail', hairColor: COLORS.pink, eyeColor: COLORS.amber, outfit: 'uniform', outfitColor: COLORS.pink, catEars: true, headset: false, background: 'sunset' },
});

export const COLOR_CHOICES = Object.freeze([
  ['violet', '紫'], ['pink', 'ピンク'], ['blue', '青'], ['red', '赤'],
  ['green', '緑'], ['black', '黒'], ['brown', '茶色'], ['white', '白'],
  ['blonde', '金'], ['amber', 'オレンジ'], ['teal', '水色'], ['navy', '紺'],
]);

const COLOR_ALIASES = [
  ['violet', /紫|パープル|violet|purple/i],
  ['pink', /ピンク|桃色|pink/i],
  ['blue', /青|ブルー|blue/i],
  ['red', /赤|レッド|red/i],
  ['green', /緑|グリーン|green/i],
  ['black', /黒|ブラック|black/i],
  ['brown', /茶色|ブラウン|brown/i],
  ['white', /白|ホワイト|シルバー|銀|white|silver/i],
  ['blonde', /金髪|金色|ブロンド|blonde|gold/i],
  ['amber', /オレンジ|橙|orange/i],
  ['teal', /水色|ターコイズ|teal|cyan/i],
  ['navy', /紺|ネイビー|navy/i],
];

const STYLE_ALIASES = {
  hairStyle: [
    ['twintail', /ツインテール|ツインテ|twintail/i],
    ['ponytail', /ポニーテール|ポニテ|ponytail/i],
    ['short', /ショート|短髪|short/i],
    ['bob', /ボブ|bob/i],
    ['long', /ロング|長髪|long/i],
  ],
  expression: [
    ['wink', /ウィンク|片目|wink/i],
    ['surprised', /びっくり|驚い|驚き|surpris/i],
    ['smile', /笑顔|にっこり|微笑|スマイル|smil/i],
    ['calm', /クール|真顔|落ち着|calm|cool/i],
  ],
  outfit: [
    ['hoodie', /パーカー|フーディ|hoodie/i],
    ['jacket', /ジャケット|ブレザー|jacket/i],
    ['uniform', /制服|セーラー|uniform/i],
    ['turtleneck', /タートル|ハイネック|turtleneck/i],
  ],
  background: [
    ['transparent', /透明|透過|背景なし|transparent/i],
    ['nebula', /宇宙|星空|ネビュラ|nebula|space/i],
    ['sunset', /夕焼け|夕暮れ|サンセット|sunset/i],
    ['mint', /ミント|パステル|mint/i],
  ],
};

const TARGETS = [
  ['hairColor', /髪(?:の毛)?(?:色)?|ヘア(?:カラー)?|hair/gi],
  ['eyeColor', /目(?:の色)?|瞳|アイカラー|eyes?/gi],
  ['outfitColor', /服(?:の色)?|衣装(?:の色)?|パーカー(?:の色)?|ジャケット(?:の色)?|outfit|clothes?/gi],
];

const ACCESSORIES = [
  ['catEars', /猫耳|ねこみみ|cat ears?/i],
  ['glasses', /メガネ|眼鏡|glasses?/i],
  ['headset', /ヘッドセット|ヘッドホン|headset|headphones?/i],
  ['ribbon', /リボン|ribbon/i],
];

const REMOVE = /外し|はずし|消し|なし|無く|なくし|取っ|取り|off|remove|without/i;
export function normalizeAvatar(candidate) {
  const source = candidate && typeof candidate === 'object' && !Array.isArray(candidate) ? candidate : {};
  const result = { ...DEFAULT_AVATAR };
  for (const [key, values] of Object.entries(OPTIONS)) {
    if (values.includes(source[key])) result[key] = source[key];
  }
  for (const key of ['hairColor', 'eyeColor', 'outfitColor']) {
    if (typeof source[key] === 'string' && /^#[\da-f]{6}$/i.test(source[key])) result[key] = source[key].toLowerCase();
  }
  if (['#f7cfbf', '#eac0a1', '#a66b55', '#705041'].includes(source.skinTone)) result.skinTone = source.skinTone;
  for (const key of ['glasses', 'catEars', 'headset', 'ribbon']) {
    if (typeof source[key] === 'boolean') result[key] = source[key];
  }
  if (typeof source.name === 'string') result.name = source.name.trim().slice(0, 24) || DEFAULT_AVATAR.name;
  return result;
}

function findAll(regex, text) {
  return Array.from(text.matchAll(new RegExp(regex.source, regex.flags.includes('g') ? regex.flags : `${regex.flags}g`)));
}

function colorMentions(text) {
  const found = [];
  for (const [name, regex] of COLOR_ALIASES) {
    for (const match of findAll(regex, text)) found.push({ name, index: match.index, length: match[0].length });
  }
  return found.sort((a, b) => a.index - b.index || b.length - a.length).filter((item, i, all) => !all.some((other, j) => j < i && item.index >= other.index && item.index < other.index + other.length));
}

function detectColors(text, updates) {
  for (const segment of text.split(/[、，,。\n]/)) {
    const colors = colorMentions(segment);
    if (!colors.length) continue;
    const targets = TARGETS.flatMap(([key, regex]) => findAll(regex, segment).map(m => ({ key, index: m.index, length: m[0].length })));
    for (const color of colors) {
      const best = targets
        .map(target => ({ ...target, distance: Math.max(0, Math.abs(target.index - color.index) - Math.max(target.length, color.length)) }))
        .sort((a, b) => a.distance - b.distance)[0];
      if (best && best.distance <= 17) updates[best.key] = COLORS[color.name];
    }
    if (updates.hairStyle && !targets.length && !updates.hairColor) updates.hairColor = COLORS[colors[0].name];
  }
}

export function applyPrompt(current, input) {
  const text = String(input ?? '').trim().slice(0, 500);
  const avatar = normalizeAvatar(current);
  if (!text) return { avatar, changes: [], reply: '髪型、色、表情、衣装などを教えてください。' };
  const updates = {};

  for (const [field, patterns] of Object.entries(STYLE_ALIASES)) {
    const match = patterns.find(([, pattern]) => pattern.test(text));
    if (match) updates[field] = match[0];
  }
  detectColors(text, updates);

  const accessoryMentions = ACCESSORIES.map(([field, pattern]) => ({ field, match: pattern.exec(text) }))
    .filter(item => item.match).sort((a, b) => a.match.index - b.match.index);
  for (const [index, item] of accessoryMentions.entries()) {
    const end = accessoryMentions[index + 1]?.match.index ?? text.length;
    const local = text.slice(item.match.index, end).split(/[、，,。]/)[0];
    // English removal words come before the item ("remove headset", "without glasses"), so look at the
    // words right before it as well; Japanese ones follow it ("メガネを外して") and are covered by `local`.
    const before = text.slice(0, item.match.index);
    const removedByPrefix = /(?:\bremove|\bwithout|\bno|\btake\s+off|\bdrop)\s+(?:the\s+|my\s+|a\s+)?$/i.test(before);
    updates[item.field] = !(REMOVE.test(local) || removedByPrefix);
  }

  // The more specific "濃い褐色" must be tested before the broader "褐色", otherwise it can never match.
  if (/色白|白い肌|fair skin/i.test(text)) updates.skinTone = '#f7cfbf';
  else if (/小麦色|日焼け肌|tan skin/i.test(text)) updates.skinTone = '#eac0a1';
  else if (/濃い褐色|deep skin/i.test(text)) updates.skinTone = '#705041';
  else if (/褐色|ダークスキン|dark skin/i.test(text)) updates.skinTone = '#a66b55';

  const nameMatch = text.match(/(?:名前|呼び名|name)\s*(?:を|は|:|：|=|に)?\s*([^\s、。！!]{1,24})/i);
  if (nameMatch) {
    const name = nameMatch[1].replace(/(?:にして|にする|です|でお願い|と呼んで|に変更).*$/u, '').trim();
    if (name) updates.name = name;
  }

  const next = normalizeAvatar({ ...avatar, ...updates });
  const changes = Object.keys(updates).filter(key => avatar[key] !== next[key]);
  const changed = changes.map(key => {
    if (key === 'name') return `名前「${next.name}」`;
    if (key === 'hairColor') return '髪色';
    if (key === 'eyeColor') return '瞳の色';
    if (key === 'outfitColor') return '衣装の色';
    if (key === 'skinTone') return '肌の色';
    if (typeof next[key] === 'boolean') return `${{ catEars: '猫耳', glasses: 'メガネ', headset: 'ヘッドセット', ribbon: 'リボン' }[key]}${next[key] ? 'ON' : 'OFF'}`;
    return LABELS[next[key]] ?? key;
  });
  const understood = Object.keys(updates).length > 0;
  const reply = changes.length
    ? `いいですね！${changed.join('・')}を反映しました。次は表情や衣装も調整してみましょう。`
    : understood
      ? 'その設定はすでに反映されています。別の色やスタイルも試せますよ。'
      : 'その表現はまだ自動認識できません。例えば「髪をピンクのボブにして、猫耳を付けて」「目を青く、笑顔にして」と伝えてください。';
  return { avatar: next, changes, reply };
}
