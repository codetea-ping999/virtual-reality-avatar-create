import { applyPrompt, COLOR_CHOICES, COLORS, DEFAULT_AVATAR, normalizeAvatar, PRESETS } from './avatar.js';
import { renderAvatar } from './render.js';
import { DEFAULT_RIG, normalizeRig, applyRig, microphoneToMouth } from './rig.js';

const $ = id => document.getElementById(id);
const storageKey = 'avatar-lab-project-v1';
const state = { avatar: { ...DEFAULT_AVATAR }, rig: { ...DEFAULT_RIG }, past: [], messages: [], colorField: 'hairColor' };
let toastTimer;
let mic = null;
let publishTimer = null;
let publishDirty = false;
let publishBusy = false;

function schedulePublish() {
  publishDirty = true;
  if (!publishTimer) publishTimer = setTimeout(flushPublish, 60);
}

async function flushPublish() {
  clearTimeout(publishTimer);
  publishTimer = null;
  if (publishBusy) return;
  publishBusy = true;
  let failed = false;
  while (publishDirty && !failed) {
    publishDirty = false;
    try {
      const response = await fetch('/api/state', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Avatar-Lab-Client': 'studio' },
        body: JSON.stringify({ avatar: state.avatar, rig: state.rig }),
      });
      // 4xx means the bridge rejected the payload; retrying cannot help. Network errors and 5xx are retried.
      if (response.status >= 500) throw new Error(`Bridge error ${response.status}`);
    } catch {
      // A disconnected OBS bridge never prevents local editing, but the latest state must reach it once it returns.
      publishDirty = true;
      failed = true;
    }
  }
  publishBusy = false;
  if (publishDirty && !publishTimer) publishTimer = setTimeout(flushPublish, failed ? 2000 : 60);
}

// Send the final neutral pose while the page is going away; keepalive lets the request outlive the page.
function publishNeutralOnUnload() {
  if (!mic && state.rig.ParamMouthOpenY === 0) return;
  state.rig = normalizeRig({ ...state.rig, ParamMouthOpenY: 0 });
  try {
    fetch('/api/state', {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'X-Avatar-Lab-Client': 'studio' },
      body: JSON.stringify({ avatar: state.avatar, rig: state.rig }),
    }).catch(() => {});
  } catch { /* Best effort only. */ }
}
let micPending = false;

function toast(message) {
  const node = $('toast');
  node.textContent = message;
  node.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => node.classList.remove('show'), 3400);
}

function loadSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (value?.avatar) state.avatar = normalizeAvatar(value.avatar);
    if (value?.rig) state.rig = normalizeRig(value.rig);
    if (Array.isArray(value?.messages)) {
      state.messages = value.messages.slice(-30).filter(item => item && ['user', 'assistant'].includes(item.role) && typeof item.text === 'string').map(item => ({ role: item.role, text: item.text.slice(0, 1000) }));
    }
  } catch {
    // Invalid or disabled browser storage must not block the editor.
  }
}

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ avatar: state.avatar, rig: state.rig, messages: state.messages.slice(-30) })); }
  catch { /* private browsing and quota errors are non-fatal */ }
}

function draw() {
  $('avatar-preview').innerHTML = renderAvatar(state.avatar);
  applyRig($('avatar-preview').querySelector('svg'), state.rig);
  updateRigControls();
  document.querySelector('.stage-frame').classList.toggle('transparent-stage', state.avatar.background === 'transparent');
  $('avatar-name').textContent = state.avatar.name;
  $('undo').disabled = !state.past.length;
  for (const [field, id] of [['hairStyle', 'hair-style'], ['outfit', 'outfit'], ['expression', 'expression'], ['background', 'background']]) {
    $(id).value = state.avatar[field];
  }
  for (const button of document.querySelectorAll('[data-preset]')) {
    const preset = PRESETS[button.dataset.preset];
    const matches = Object.keys(preset).every(key => preset[key] === state.avatar[key]);
    button.classList.toggle('active', matches);
  }
  for (const button of document.querySelectorAll('[data-color-field]')) {
    button.classList.toggle('active', button.dataset.colorField === state.colorField);
  }
  const swatches = $('swatches');
  swatches.replaceChildren();
  for (const [key, label] of COLOR_CHOICES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'swatch';
    button.style.background = COLORS[key];
    button.title = label;
    button.setAttribute('aria-label', `${label}に変更`);
    button.setAttribute('aria-pressed', String(state.avatar[state.colorField] === COLORS[key]));
    button.classList.toggle('selected', state.avatar[state.colorField] === COLORS[key]);
    button.addEventListener('click', () => updateAvatar({ [state.colorField]: COLORS[key] }));
    swatches.append(button);
  }
}

function updateRigControls() {
  for (const slider of document.querySelectorAll('[data-rig-field]')) {
    const field = slider.dataset.rigField;
    slider.value = field === 'eyes' ? state.rig.ParamEyeLOpen : state.rig[field];
  }
  $('rig-angle-x').textContent = `${state.rig.ParamAngleX.toFixed(0)}°`;
  $('rig-angle-z').textContent = `${state.rig.ParamAngleZ.toFixed(0)}°`;
  $('rig-eyes').textContent = `${Math.round(state.rig.ParamEyeLOpen * 100)}%`;
  $('rig-mouth').textContent = `${Math.round(state.rig.ParamMouthOpenY * 100)}%`;
}

function updateRig(changes, persist = true) {
  const next = normalizeRig({ ...state.rig, ...changes });
  if (JSON.stringify(next) === JSON.stringify(state.rig)) return;
  state.rig = next;
  applyRig($('avatar-preview').querySelector('svg'), state.rig);
  updateRigControls();
  if (persist) save();
  schedulePublish();
}

function updateAvatar(changes) {
  const next = normalizeAvatar({ ...state.avatar, ...changes });
  if (JSON.stringify(next) === JSON.stringify(state.avatar)) return false;
  state.past.push(state.avatar);
  if (state.past.length > 30) state.past.shift();
  state.avatar = next;
  draw();
  save();
  schedulePublish();
  return true;
}

function addMessage(role, message) {
  state.messages.push({ role, text: String(message).slice(0, 1000) });
  state.messages = state.messages.slice(-30);
  const container = $('chat-messages');
  const row = document.createElement('div');
  row.className = `chat-message ${role === 'user' ? 'user-message' : 'assistant-message'}`;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = message;
  if (role === 'assistant') {
    const mark = document.createElement('span');
    mark.className = 'chat-bubble-icon';
    mark.textContent = '✳';
    row.append(mark);
    const caption = document.createElement('small');
    caption.textContent = 'DESIGN ASSISTANT';
    bubble.append(caption);
  }
  row.append(bubble);
  container.append(row);
  container.scrollTop = container.scrollHeight;
  save();
}

function chat(text) {
  const message = text.trim();
  if (!message) return;
  addMessage('user', message);
  const result = applyPrompt(state.avatar, message);
  if (result.changes.length) updateAvatar(result.avatar);
  addMessage('assistant', result.reply);
  $('prompt-input').value = '';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function baseName() {
  return state.avatar.name.replace(/[^a-zA-Z0-9\u3040-\u30ff\u3400-\u9fff_-]/g, '_').slice(0, 32) || 'avatar';
}

function exportSvg() {
  downloadBlob(new Blob([renderAvatar(state.avatar)], { type: 'image/svg+xml;charset=utf-8' }), `${baseName()}.svg`);
  toast('SVGを書き出しました');
}

async function exportPng() {
  const svg = new Blob([renderAvatar(state.avatar)], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svg);
  try {
    const image = new Image();
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = url; });
    const canvas = document.createElement('canvas');
    canvas.width = 880;
    canvas.height = 1120;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('PNG unavailable');
    downloadBlob(blob, `${baseName()}.png`);
    toast('PNG (880 × 1120) を書き出しました');
  } catch {
    toast('PNGの書き出しに失敗しました。SVGでお試しください。');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function saveProject() {
  const file = { version: 1, kind: 'avatar-lab-2d-project', avatar: state.avatar, rig: state.rig };
  downloadBlob(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }), `${baseName()}-avatar.json`);
  toast('プロジェクト設定を保存しました');
}

function importProject(file) {
  if (!file) return;
  if (file.size > 1024 * 1024) { toast('1MB以下のJSONファイルを選択してください'); return; }
  file.text().then(text => {
    const data = JSON.parse(text);
    if (data?.kind !== 'avatar-lab-2d-project' || data?.version !== 1 || !data.avatar || typeof data.avatar !== 'object' || Array.isArray(data.avatar)) {
      throw new Error('Unsupported project');
    }
    updateAvatar(normalizeAvatar(data.avatar));
    if (data.rig) updateRig(normalizeRig(data.rig));
    toast('プロジェクトを読み込みました');
  }).catch(() => toast('対応したプロジェクトJSONを読み込めませんでした'));
}

async function stopMicrophone() {
  if (!mic) return;
  const old = mic;
  mic = null;
  clearInterval(old.timer);
  old.stream.getTracks().forEach(track => track.stop());
  await old.context.close().catch(() => {});
  $('avatar-preview').classList.remove('speaking');
  updateRig({ ParamMouthOpenY: 0 });
  $('mic-label').textContent = 'MIC OFF';
  $('mic').classList.remove('active');
  $('mic').setAttribute('aria-pressed', 'false');
}

async function toggleMicrophone() {
  if (mic) { await stopMicrophone(); return; }
  if (!navigator.mediaDevices?.getUserMedia) { toast('マイクは localhost または HTTPS で利用できます'); return; }
  // A second click while the permission prompt is open would acquire a second stream and lose the first.
  if (micPending) return;
  micPending = true;
  $('mic').disabled = true;
  let stream;
  let context;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser); // Never connect the microphone to speakers.
    const buffer = new Float32Array(analyser.fftSize);
    const session = { stream, context, timer: 0 };
    mic = session;
    function tick() {
      if (mic !== session) return;
      analyser.getFloatTimeDomainData(buffer);
      const rms = Math.sqrt(buffer.reduce((sum, x) => sum + x * x, 0) / buffer.length);
      const mouth = microphoneToMouth(rms);
      if (Math.abs(mouth - state.rig.ParamMouthOpenY) > 0.045 || (mouth === 0 && state.rig.ParamMouthOpenY !== 0)) updateRig({ ParamMouthOpenY: mouth }, false);
    }
    // requestAnimationFrame is paused in hidden tabs, which would freeze the mouth open; a timer keeps sampling.
    session.timer = setInterval(tick, 33);
    tick();
    $('mic-label').textContent = 'MIC ON';
    $('mic').classList.add('active');
    $('mic').setAttribute('aria-pressed', 'true');
    toast('マイク連動プレビューを開始しました（音声は保存されません）');
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    await context?.close().catch(() => {});
    toast('マイクを利用できません。ブラウザの許可をご確認ください');
  } finally {
    micPending = false;
    $('mic').disabled = false;
  }
}

loadSaved();
draw();
schedulePublish();
for (const item of state.messages) {
  // Restore without re-adding the messages to persistent history.
  const row = document.createElement('div');
  row.className = `chat-message ${item.role === 'user' ? 'user-message' : 'assistant-message'}`;
  if (item.role === 'assistant') {
    const symbol = document.createElement('span'); symbol.className = 'chat-bubble-icon'; symbol.textContent = '✳'; row.append(symbol);
  }
  const bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.textContent = item.text;
  row.append(bubble);
  $('chat-messages').append(row);
}
$('chat-messages').scrollTop = $('chat-messages').scrollHeight;

$('prompt-form').addEventListener('submit', event => { event.preventDefault(); chat($('prompt-input').value); });
$('prompt-input').addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); $('prompt-form').requestSubmit(); }
});
$('quick-prompts').addEventListener('click', event => {
  const button = event.target.closest('[data-prompt]');
  if (button) chat(button.dataset.prompt);
});
$('preset-list').addEventListener('click', event => {
  const button = event.target.closest('[data-preset]');
  if (!button) return;
  updateAvatar(PRESETS[button.dataset.preset]);
  toast(`${button.dataset.preset.toUpperCase()} のプリセットを選択しました`);
});
for (const [field, id] of [['hairStyle', 'hair-style'], ['outfit', 'outfit'], ['expression', 'expression'], ['background', 'background']]) {
  $(id).addEventListener('change', event => updateAvatar({ [field]: event.target.value }));
}
$('color-row').addEventListener('click', event => {
  const button = event.target.closest('[data-color-field]');
  if (button) { state.colorField = button.dataset.colorField; draw(); }
});
$('undo').addEventListener('click', () => {
  if (!state.past.length) return;
  state.avatar = state.past.pop();
  draw(); save(); schedulePublish(); toast('ひとつ前のデザインに戻しました');
});
$('reset').addEventListener('click', () => { updateAvatar(DEFAULT_AVATAR); toast('初期デザインに戻しました'); });
$('download-svg').addEventListener('click', exportSvg);
$('download-png').addEventListener('click', exportPng);
$('download-json').addEventListener('click', saveProject);
$('import-json').addEventListener('click', () => $('import-input').click());
$('import-input').addEventListener('change', event => { importProject(event.target.files?.[0]); event.target.value = ''; });
$('mic').addEventListener('click', toggleMicrophone);
$('open-perform').addEventListener('click', () => window.open('/perform.html', '_blank', 'noopener'));
$('copy-obs').addEventListener('click', async () => {
  const url = `${location.origin}/perform.html`;
  try { await navigator.clipboard.writeText(url); toast('OBSブラウザソースのURLをコピーしました'); }
  catch { toast(`URLをコピーできませんでした。${url} をOBSに入力してください`); }
});
$('reset-pose').addEventListener('click', () => { updateRig(DEFAULT_RIG); toast('ポーズを初期化しました'); });
for (const slider of document.querySelectorAll('[data-rig-field]')) {
  slider.addEventListener('input', event => {
    const value = Number(event.target.value);
    const field = event.target.dataset.rigField;
    updateRig(field === 'eyes' ? { ParamEyeLOpen: value, ParamEyeROpen: value } : { [field]: value });
  });
}
window.addEventListener('pagehide', () => {
  publishNeutralOnUnload();
  if (mic) { clearInterval(mic.timer); mic.stream.getTracks().forEach(track => track.stop()); mic.context.close().catch(() => {}); mic = null; }
});
