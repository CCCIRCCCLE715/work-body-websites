import { previewPack, detailPacks } from './frame-packs-2k-v8.js';
const hero = document.querySelector('.hero');
const canvas = document.querySelector('.scene');
const context = canvas.getContext('2d', { alpha: false });
const button = document.querySelector('.tracking');
const label = button.querySelector('span');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const count = 289;
const frames = new Array(count);
const cache = new Map();
const pending = new Map();
const limit = 12;
let enabled = true;
let loaded = false;
let fullReady = false;
let lastPointer = null;
let position = 0;
let target = 0;
let shown = -1;
let tick = 0;
let previousTime = 0;
let activeTouch = null;
let hasPointer = false;
let cycling = false;
const loopStart = 64;
const loopLength = 168;
const wrap = value => loopStart + ((value - loopStart) % loopLength + loopLength) % loopLength;
const shortest = value => ((value + loopLength / 2) % loopLength + loopLength) % loopLength - loopLength / 2;
button.disabled = true;

function updateButton() {
  button.setAttribute('aria-pressed', String(enabled));
  button.setAttribute('aria-label', enabled ? '暂停视线跟随' : '开启视线跟随');
  label.textContent = !loaded ? '正在加载视线跟随' : enabled ? 'MOVE TO EXPLORE' : '点击开启视线跟随';
  button.setAttribute('aria-busy', String(!loaded));
}
updateButton();

async function bitmap(index) {
  if (cache.has(index)) {
    const image = cache.get(index);
    cache.delete(index);
    cache.set(index, image);
    return image;
  }
  if (pending.has(index)) return pending.get(index);
  const decoding = createImageBitmap(frames[index]).then(image => {
    pending.delete(index);
    cache.set(index, image);
    while (cache.size > limit) {
      const oldest = cache.keys().next().value;
      cache.get(oldest).close();
      cache.delete(oldest);
    }
    return image;
  });
  pending.set(index, decoding);
  return decoding;
}

function paint(index) {
  const image = cache.get(index);
  if (!image || index === shown) return;
  // One opaque draw replaces the whole frame. Never clear, fade, mask or move it.
  context.drawImage(image, 0, 0);
  shown = index;
  hero.dataset.painted = 'true';
}

function wake() {
  if (!tick && loaded && !document.hidden) {
    previousTime = 0;
    tick = requestAnimationFrame(animate);
  }
}

function animate(time) {
  tick = 0;
  const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 1 / 60;
  previousTime = time;
  const difference = target - position;
  // Walk the original sequence in either direction, with no frame crossfades.
  const step = Math.sign(difference) * Math.min(Math.abs(difference), 240 * dt, Math.max(0.2, Math.abs(difference) * (1 - Math.exp(-dt / 0.10))));
  const next = motion.matches || Math.abs(difference) < 0.35 ? target : position + step;
  const sourceIndex = cycling ? wrap(Math.round(next)) : Math.round(next);
  const index = fullReady ? sourceIndex : Math.round(sourceIndex / 8) * 8;
  if (cache.has(index)) {
    position = next;
    paint(index);
    if (hasPointer && !cycling && Math.abs(position - target) < 0.35) cycling = true;
  } else {
    bitmap(index).then(wake).catch(showLoadError);
  }
  // Decode a bounded neighbourhood; compressed source frames stay in memory.
  const direction = Math.sign(difference) || 1;
  for (let offset = 1; offset <= 8; offset++) {
    const source = cycling ? Math.round(wrap(sourceIndex + direction * offset)) : Math.max(0, Math.min(count - 1, sourceIndex + direction * offset));
    const neighbour = fullReady ? source : Math.round(source / 8) * 8;
    if (!cache.has(neighbour) && !pending.has(neighbour)) bitmap(neighbour).catch(showLoadError);
  }
  if (Math.abs(position - target) > 0.01) tick = requestAnimationFrame(animate);
}

// Calibrated against the actual sample, rather than assuming constant angular speed.
// Angle is clockwise on screen: right, down, left, up, right.
const directions = [[0, 150], [Math.PI / 4, 169], [Math.PI / 2, 185], [Math.PI * 3 / 4, 200], [Math.PI, 222], [Math.PI * 5 / 4, 232], [Math.PI * 3 / 2, 274], [Math.PI * 7 / 4, 299], [Math.PI * 2, 318]];
function follow(event) {
  lastPointer = { clientX: event.clientX, clientY: event.clientY };
  if (!enabled || !loaded) return;
  const bounds = canvas.getBoundingClientRect();
  const scale = Math.min(bounds.width / 2560, bounds.height / 1440);
  const width = 2560 * scale, height = 1440 * scale;
  const left = bounds.left + (bounds.width - width) / 2;
  const top = bounds.top + (bounds.height - height) / 2;
  const x = (event.clientX - left - width * 0.5) / (width * 0.24);
  const y = (event.clientY - top - height * 0.54) / (height * 0.36);
  hasPointer = true;
  if (Math.hypot(x, y) < 0.16) return neutral();
  const angle = (Math.atan2(y, x) + Math.PI * 2) % (Math.PI * 2);
  const end = directions.findIndex(point => point[0] >= angle);
  const [a, ta] = directions[Math.max(0, end - 1)];
  const [b, tb] = directions[end];
  const source = wrap(Math.round(a === b ? ta : ta + (tb - ta) * (angle - a) / (b - a)));
  target = cycling ? position + shortest(source - wrap(position)) : source;
  wake();
}
function neutral() {
  lastPointer = null;
  hasPointer = false;
  if (cycling) position = wrap(position);
  cycling = false;
  target = position < (count - 1) / 2 ? 0 : count - 1;
  wake();
}
function setEnabled(value) {
  enabled = value;
  updateButton();
  if (!value) {
    if (cycling) position = wrap(position);
    cycling = false;
    target = Math.round(position);
    wake();
  }
}
button.addEventListener('click', () => setEnabled(!enabled));
hero.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' && event.pointerId !== activeTouch) return;
  follow(event);
});
hero.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch') {
    if (activeTouch !== null) return;
    activeTouch = event.pointerId;
  }
  follow(event);
});
for (const type of ['pointerup', 'pointercancel']) hero.addEventListener(type, event => {
  if (event.pointerId === activeTouch) { activeTouch = null; if (enabled) neutral(); }
});
hero.addEventListener('pointerleave', () => { if (enabled) neutral(); });
window.addEventListener('blur', () => { if (enabled) neutral(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelAnimationFrame(tick); tick = 0; }
  else wake();
});
motion.addEventListener('change', wake);

let failed = false;
function showLoadError(error) {
  if (failed) return;
  failed = true;
  loaded = false;
  cancelAnimationFrame(tick);
  tick = 0;
  button.disabled = true;
  label.textContent = '刷新后继续探索';
  console.error('Frame sequence could not load', error);
}

async function loadPack(pack) {
  const response = await fetch(new URL(`head-frames/${pack.file}`, import.meta.url));
  if (!response.ok) throw new Error(`${pack.file}: ${response.status}`);
  const data = await response.blob();
  for (const [index, offset, length] of pack.entries) frames[index] = data.slice(offset, offset + length, 'image/webp');
}

async function load() {
  await loadPack(previewPack);
  await Promise.all(previewPack.entries.slice(0, 3).map(([index]) => bitmap(index)));
  paint(0);
  loaded = true;
  button.disabled = false;
  updateButton();
  hero.dataset.ready = 'true';
  document.body.dataset.ready = 'true';
  if (lastPointer) follow(lastPointer);
  // Refinement never blocks pointer input; every preview is itself a complete frame.
  Promise.all(detailPacks.map(loadPack)).then(() => {
    fullReady = true;
    wake();
  }).catch(error => {
    button.title = '细节帧未加载完成，仍可继续跟随';
    console.error('Detailed frames could not load', error);
  });
}
load().catch(showLoadError);

// Small read-only surface for verifying source frame and fixed viewport placement.
window.framePlayer = { get state() { return { ready: loaded, fullReady, enabled, frame: shown, target, cached: cache.size, count, hasPointer }; } };
