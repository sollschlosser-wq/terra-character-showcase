const cover = document.querySelector('#cover');
const video = document.querySelector('#gaze');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

// Original portrait-gaze.mp4, frames 56–81 inclusive at 24 fps.
// The first frames look slightly right. Frame 65 looks forward.
// Keep the eyelids, head and hair in sync by seeking the complete shot.
const center = 9;
let target = center;
let frame = center;
let lift = 0;
let targetLift = 0;
let visible = true;
let active = false;
let request = 0;
let last = 0;
let pendingFrame = center;
let shownFrame = -1;
const landscape = matchMedia('(min-aspect-ratio:1/1)');
let loading;
let loaded;

// A local blob allows frame seeking even on servers without byte ranges.
async function loadClip(path) {
  loading?.abort();
  const controller = new AbortController();
  loading = controller;
  try {
    const response = await fetch(path, {signal:controller.signal});
    if (!response.ok) throw new Error('Portrait video HTTP ' + response.status);
    const blob = await response.blob();
    if (controller.signal.aborted) return;
    const url = URL.createObjectURL(blob);
    loaded = path;
    shownFrame = -1;
    video.preload = 'auto';
    video.src = url;
    video.addEventListener('loadeddata', () => URL.revokeObjectURL(url), {once:true});
  } catch (error) {
    if (!controller.signal.aborted) console.warn('使用静态肖像', error);
  } finally {
    if (loading === controller) loading = null;
  }
}

function seek() {
  if (video.seeking || video.readyState < 1 || shownFrame === pendingFrame) return;
  shownFrame = pendingFrame;
  video.currentTime = (pendingFrame + .4) / 24;
}

function tick(now) {
  const dt = Math.min(50, now - last);
  last = now;
  const ease = 1 - Math.exp(-dt / 125);
  frame += (target - frame) * ease;
  lift += (targetLift - lift) * ease;
  video.style.setProperty('--glance-y', lift.toFixed(2) + 'px');
  pendingFrame = Math.round(frame);
  seek();
  request = Math.abs(frame - target) > .035 || Math.abs(lift - targetLift) > .03
    ? requestAnimationFrame(tick) : 0;
}

function wake() {
  if (request || !visible || document.hidden || reduced.matches) return;
  last = performance.now();
  request = requestAnimationFrame(tick);
}

function follow(event) {
  if (!visible || reduced.matches || !event.isPrimary) return;
  const rect = cover.getBoundingClientRect();
  const x = Math.max(-1, Math.min(1, (event.clientX - rect.left) * 2 / rect.width - 1));
  const y = Math.max(-1, Math.min(1, (event.clientY - rect.top) * 2 / rect.height - 1));
  // Dead zone around the viewer. Vertical motion is a small framing shift,
  // never a forced rotation of the pupils.
  const amount = Math.max(0, (Math.abs(x) - .08) / .92);
  target = center + (x < 0 ? 14 : -6) * amount;
  targetLift = y * Math.min(4, rect.height * .005);
  wake();
}

function reset() {
  target = center;
  targetLift = 0;
  wake();
}

function sync() {
  active = visible && !document.hidden && !reduced.matches;
  if (!active) {
    cancelAnimationFrame(request);
    request = 0;
    cover.classList.remove('is-video-ready');
    frame = target = pendingFrame = center;
    lift = targetLift = 0;
    video.style.removeProperty('--glance-y');
    return;
  }
  const path = landscape.matches ? 'assets/portrait-wide.mp4' : 'assets/portrait-tall.mp4';
  if (loaded !== path) {
    if (!loading) loadClip(path);
  } else if (video.readyState >= 2 && shownFrame === center && !video.seeking) {
    cover.classList.add('is-video-ready');
  }
  wake();
}

video.addEventListener('loadedmetadata', seek);
video.addEventListener('seeked', () => {
  if (!active) return;
  cover.classList.add('is-video-ready');
  seek();
});
video.addEventListener('error', () => cover.classList.remove('is-video-ready'));
cover.addEventListener('pointermove', follow);
cover.addEventListener('pointerdown', follow);
cover.addEventListener('pointerleave', reset);
cover.addEventListener('pointercancel', reset);
window.addEventListener('blur', reset);
document.addEventListener('visibilitychange', sync);
reduced.addEventListener('change', sync);
landscape.addEventListener('change', () => {
  loading?.abort();
  loading = null;
  cover.classList.remove('is-video-ready');
  sync();
});
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(cover);
sync();
