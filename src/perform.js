import { DEFAULT_AVATAR, normalizeAvatar } from './avatar.js';
import { DEFAULT_RIG, normalizeRig, applyRig } from './rig.js';
import { renderAvatar } from './render.js';

const stage = document.getElementById('avatar-stage');
const debug = document.getElementById('debug-panel');
const status = document.getElementById('debug-status');
debug.hidden = new URL(location.href).searchParams.get('debug') !== '1';

let signature = '';
let currentRig = { ...DEFAULT_RIG };

function display(state) {
  const avatar = normalizeAvatar(state?.avatar ?? DEFAULT_AVATAR);
  // The OBS feed is ALWAYS transparent, irrespective of the editor's stage background.
  avatar.background = 'transparent';
  currentRig = normalizeRig(state?.rig ?? DEFAULT_RIG);
  const nextSignature = JSON.stringify(avatar);
  if (nextSignature !== signature) {
    stage.innerHTML = renderAvatar(avatar);
    signature = nextSignature;
  }
  applyRig(stage.querySelector('svg'), currentRig);
}

display({ avatar: DEFAULT_AVATAR, rig: DEFAULT_RIG });

// Once the stream has delivered a state, a slower initial GET must not replace it
// with an older snapshot: the server only sends again when something changes.
let streamDelivered = false;

async function initialSnapshot() {
  try {
    const response = await fetch('/api/state', { cache: 'no-store' });
    if (!response.ok) return;
    const state = await response.json();
    if (!streamDelivered) display(state);
  } catch { /* EventSource will retry. */ }
}

if (typeof EventSource === 'function') {
  const stream = new EventSource('/api/events');
  stream.addEventListener('open', () => { status.textContent = '接続中 · LIVE'; });
  stream.addEventListener('message', event => {
    try {
      const state = JSON.parse(event.data);
      streamDelivered = true;
      display(state);
    } catch { /* Ignore malformed events. */ }
  });
  stream.addEventListener('error', () => { status.textContent = '接続を再試行中...'; });
  window.addEventListener('pagehide', () => stream.close());
} else {
  status.textContent = 'このブラウザはEventSourceに対応していません';
}

initialSnapshot();

// Subtle idle breathing and periodic blinks make a static source feel alive.
// Manual/talking controls always take precedence over the idle values.
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
let lastFrame = 0;
let animationFrame = 0;
function idleFrame(now) {
  if (!reduceMotion && now - lastFrame > 32) {
    lastFrame = now;
    const pose = { ...currentRig };
    if (Math.abs(pose.ParamBodyAngleX) < 0.01) pose.ParamBodyAngleX = Math.sin(now / 1900) * 1.7;
    const blinkPhase = now % 5100;
    if (blinkPhase >= 4910 && pose.ParamEyeLOpen >= 0.99 && pose.ParamEyeROpen >= 0.99) {
      const closing = Math.sin(((blinkPhase - 4910) / 190) * Math.PI);
      pose.ParamEyeLOpen = Math.max(0.06, 1 - closing * 0.94);
      pose.ParamEyeROpen = pose.ParamEyeLOpen;
    }
    applyRig(stage.querySelector('svg'), pose);
  }
  animationFrame = requestAnimationFrame(idleFrame);
}
if (!reduceMotion) animationFrame = requestAnimationFrame(idleFrame);
window.addEventListener('pagehide', () => cancelAnimationFrame(animationFrame));
