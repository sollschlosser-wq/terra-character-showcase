// The supplied turntable footage records one orbit; seek it rather than play it.
(() => {
  const viewer = document.querySelector('#scene-orbit');
  if (!viewer) return;
  const video = viewer.querySelector('video');
  const slider = document.querySelector('#orbit-angle');
  const status = document.querySelector('#orbit-status');
  const left = document.querySelector('#orbit-left');
  const right = document.querySelector('#orbit-right');
  const reset = document.querySelector('#orbit-reset');
  let angle = 0, wantedTime = 0, ready = false, loading = false, failed = false, drag = null;
  let hasInteracted = false;
  const normalize = value => ((value % 360) + 360) % 360;
  function message() {
    if (failed) status.textContent = '场景未能加载，点击复位重试';
    else if (loading && !ready && hasInteracted) status.textContent = '场景载入中';
    else status.textContent = hasInteracted ? '' : '左右拖动，环绕观看';
  }
  function load() {
    if (loading || ready) return;
    loading = true; failed = false; message();
    video.preload = 'auto';
    video.src = video.dataset.src;
    video.load();
  }
  function seek() {
    if (!ready || video.seeking) return;
    const lastFrame = Math.max(0, video.duration - 1 / 25);
    wantedTime = Math.min(lastFrame, angle / 360 * video.duration);
    if (Math.abs(video.currentTime - wantedTime) < 1 / 50) return;
    try { video.currentTime = wantedTime; }
    catch { fail(); }
  }
  function setAngle(value, interacted = true) {
    angle = normalize(value);
    hasInteracted ||= interacted;
    viewer.classList.toggle('has-interacted', hasInteracted);
    const displayAngle = Math.min(359, Math.round(angle));
    slider.value = String(displayAngle);
    slider.setAttribute('aria-valuetext', `${displayAngle}度`);
    if (!failed) { load(); seek(); }
    message();
  }
  function fail() {
    failed = true; loading = false; ready = false;
    drag = null; viewer.classList.remove('is-dragging'); message();
  }
  function mediaReady() {
    if (!Number.isFinite(video.duration) || video.duration <= 0) { fail(); return; }
    ready = true; loading = false; failed = false;
    video.pause(); seek(); message();
  }
  video.addEventListener('loadedmetadata', mediaReady);
  video.addEventListener('loadeddata', mediaReady);
  video.addEventListener('seeked', seek);
  video.addEventListener('error', fail);
  // Seek operations never enable sound or autoplay.
  video.muted = true;
  video.addEventListener('play', () => video.pause());
  slider.addEventListener('input', () => setAngle(Number(slider.value)));
  left.addEventListener('click', () => setAngle(angle - 15));
  right.addEventListener('click', () => setAngle(angle + 15));
  reset.addEventListener('click', () => {
    if (failed) { video.removeAttribute('src'); video.load(); loading = false; failed = false; }
    setAngle(0);
  });
  viewer.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, angle };
    viewer.setPointerCapture(event.pointerId);
    viewer.classList.add('is-dragging');
    hasInteracted = true; load(); message();
  });
  viewer.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    setAngle(drag.angle + (event.clientX - drag.x) / Math.max(1, viewer.clientWidth) * 360);
  });
  function release(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = null; viewer.classList.remove('is-dragging');
  }
  viewer.addEventListener('pointerup', release);
  viewer.addEventListener('pointercancel', release);
  viewer.addEventListener('lostpointercapture', release);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { drag = null; viewer.classList.remove('is-dragging'); video.pause(); }
  });
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect(); load();
  }, { rootMargin: '300px' });
  observer.observe(viewer);
})();
