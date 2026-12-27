// The parameter IDs and ranges follow Live2D Cubism's standard parameter list.
// This module drives our SVG preview; it does NOT load or generate a Cubism .moc3 model.
export const RIG_RANGES = Object.freeze({
  ParamAngleX: [-30, 0, 30],
  ParamAngleY: [-30, 0, 30],
  ParamAngleZ: [-30, 0, 30],
  ParamEyeLOpen: [0, 1, 1],
  ParamEyeROpen: [0, 1, 1],
  ParamMouthOpenY: [0, 0, 1],
  ParamMouthForm: [-1, 0, 1],
  ParamBodyAngleX: [-10, 0, 10],
});

export const DEFAULT_RIG = Object.freeze(Object.fromEntries(
  Object.entries(RIG_RANGES).map(([id, [, defaultValue]]) => [id, defaultValue]),
));

export function normalizeRig(candidate) {
  const source = candidate && typeof candidate === 'object' && !Array.isArray(candidate) ? candidate : {};
  const result = { ...DEFAULT_RIG };
  for (const [id, [min, , max]] of Object.entries(RIG_RANGES)) {
    if (typeof source[id] === 'number' && Number.isFinite(source[id])) {
      result[id] = Math.max(min, Math.min(max, source[id]));
    }
  }
  return result;
}

export function microphoneToMouth(rms) {
  if (!Number.isFinite(rms) || rms <= 0.025) return 0;
  return Math.min(1, (rms - 0.025) * 9);
}

export function applyRig(svg, candidate) {
  if (!svg) return;
  const rig = normalizeRig(candidate);
  const x = (rig.ParamAngleX / 30) * 11;
  const y = (-rig.ParamAngleY / 30) * 8;
  const z = rig.ParamAngleZ * 0.46;
  const transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${z.toFixed(2)}deg)`;
  for (const node of svg.querySelectorAll('[data-rig="head-back"], [data-rig="head-front"]')) {
    node.style.transformBox = 'view-box';
    node.style.transformOrigin = '220px 280px';
    node.style.transform = transform;
  }

  const body = svg.querySelector('[data-rig="body"]');
  if (body) {
    body.style.transformBox = 'view-box';
    body.style.transformOrigin = '220px 430px';
    body.style.transform = `translateX(${(rig.ParamBodyAngleX * 0.4).toFixed(2)}px)`;
  }

  for (const [eye, param] of [['left', 'ParamEyeLOpen'], ['right', 'ParamEyeROpen']]) {
    const node = svg.querySelector(`.avatar-eye[data-eye="${eye}"]`);
    if (!node) continue; // A wink preset has a deliberately closed eye.
    node.style.animation = rig[param] >= 0.99 ? '' : 'none';
    node.style.transformBox = 'fill-box';
    node.style.transformOrigin = 'center';
    node.style.transform = rig[param] >= 0.99 ? '' : `scaleY(${Math.max(0.06, rig[param]).toFixed(3)})`;
  }

  const opened = rig.ParamMouthOpenY > 0.09;
  const closedMouth = svg.querySelector('.mouth-closed');
  if (closedMouth) closedMouth.style.display = opened ? 'none' : 'inline';
  for (const node of svg.querySelectorAll('.mouth-open')) {
    node.style.display = opened ? 'inline' : 'none';
    node.style.transformBox = 'fill-box';
    node.style.transformOrigin = 'center';
    node.style.transform = `scaleY(${(0.35 + rig.ParamMouthOpenY * 0.9).toFixed(3)})`;
  }
}
