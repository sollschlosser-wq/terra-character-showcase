const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const cover = document.querySelector('.world-cover');
const coverVideo = document.querySelector('#cover-video');
let coverVisible = true;
function syncCoverVideo() {
  if (!coverVideo) return;
  if (coverVisible && !reducedMotion.matches && !document.hidden) {
    coverVideo.play().then(() => { if (coverVisible && !reducedMotion.matches && !document.hidden) cover.classList.add('is-video-ready'); else coverVideo.pause(); }).catch(() => cover.classList.remove('is-video-ready'));
  } else { coverVideo.pause(); cover.classList.remove('is-video-ready'); }
}
new IntersectionObserver(entries => { coverVisible = entries[0].isIntersecting; syncCoverVideo(); }).observe(cover);
document.addEventListener('visibilitychange', syncCoverVideo);
reducedMotion.addEventListener('change', syncCoverVideo);
syncCoverVideo();

const storyFrames = [
  { src:'assets/story/scene-01-corridor.webp', title:'07号管廊', alt:'地下管廊里，钟澈循着翠绿尾光走向暗处' },
  { src:'assets/story/scene-02-doorway.webp', title:'检修门的另一面', alt:'钢铁检修门背后，展开幽光母湖与浮空石岛' },
  { src:'assets/story/scene-03-truth.webp', title:'母湖的秘密', alt:'母湖湖心石坛与印有NODE-07的巨锁' },
  { src:'assets/story/scene-04-shatter.webp', title:'她的选择', alt:'红色警报下，钟澈护住滴哩哩，捏碎返程红核' }
];
const storyArt = document.querySelector('#story-art');
const storyImage = document.querySelector('#story-image');
const frameButtons = [...document.querySelectorAll('[data-frame]')];
const transition = createLiquidTransition(storyImage, reducedMotion);
let frameRevision = 0;
let requestedFrame = 0;
const zoomFrame = document.querySelector('.film-zoom');
function stepFrame(delta) {
  frameButtons[(requestedFrame + delta + frameButtons.length) % frameButtons.length].click();
}
storyImage.addEventListener('click', () => stepFrame(1));
storyImage.addEventListener('contextmenu', event => {
  event.preventDefault();
  stepFrame(-1);
});
storyImage.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  stepFrame(event.key === 'ArrowLeft' ? -1 : 1);
});
const entrance = document.querySelector('#entrance');
let entranceVisible = false;
function syncEntrance() {
  if (entranceVisible && !document.hidden && !reducedMotion.matches) {
    entrance.play().catch(() => {});
  } else entrance.pause();
}
new IntersectionObserver(([entry]) => {
  entranceVisible = entry.intersectionRatio >= .25;
  syncEntrance();
}, { threshold: .25 }).observe(entrance);
document.addEventListener('visibilitychange', syncEntrance);
reducedMotion.addEventListener('change', syncEntrance);
// Native scrolling pins each stage only for its own track. Buttons move to the
// corresponding position, so the next wheel or touch gesture continues from it.
function scrollSequence(track, stage, count, render) {
  let last = -1;
  function update() {
    const rect = track.getBoundingClientRect();
    const range = rect.height - stage.offsetHeight;
    if (range <= 0 || rect.bottom <= 0 || rect.top >= innerHeight) return;
    const index = Math.max(0, Math.min(count - 1, Math.round(-rect.top / range * (count - 1))));
    if (index !== last) {
      last = index;
      render(index);
    }
  }
  addEventListener('scroll', update, { passive:true });
  addEventListener('resize', update);
  update();
  return index => {
    const rect = track.getBoundingClientRect();
    last = index;
    scrollTo({top:scrollY + rect.top + (rect.height - stage.offsetHeight) * index / (count - 1), behavior:'instant'});
    render(index);
  };
}
const jumpFrame = scrollSequence(document.querySelector('#prologue'), document.querySelector('#film'), frameButtons.length, index => {
  if (index !== requestedFrame) showFrame(frameButtons[index]);
});
frameButtons.forEach((button,i) => button.addEventListener('click', () => jumpFrame(i)));
function showFrame(button) {
  requestedFrame = Number(button.dataset.frame);
  const frame = storyFrames[requestedFrame];
  const request = ++frameRevision;
  storyImage.setAttribute('aria-busy','true');
  const image = new Image();
  image.dataset.focus = requestedFrame === 0 ? '58' : '50';
  image.onload = () => {
    if (request !== frameRevision) return;
    const rect = storyImage.getBoundingClientRect();
    if (Math.abs(rect.top) < 2 && storyArt.getAttribute('src') !== frame.src) transition(storyArt, image);
    storyArt.dataset.focus = image.dataset.focus;
    storyArt.src = frame.src; storyArt.alt = frame.alt;
    zoomFrame.dataset.image = frame.src; zoomFrame.dataset.title = frame.title;
    zoomFrame.setAttribute('aria-label',`放大查看${frame.title}`);
    storyImage.setAttribute('aria-busy','false');
    document.querySelector('#frame-caption').textContent = frame.title;
    frameButtons.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
  };
  image.onerror = () => { if (request === frameRevision) { requestedFrame = frameButtons.findIndex(item => item.getAttribute('aria-pressed') === 'true'); storyImage.setAttribute('aria-busy','false'); document.querySelector('#frame-caption').textContent = '画面未加载，请再次选择'; } };
  image.src = frame.src;
}

const places = {
  lake: { kicker: 'THE THRESHOLD & MOTHER LAKE', title: '城市之下，另一种呼吸。', copy: '现代管廊的背面，叠置着母湖的支流。人类与里界生灵共享同一座坐标，却无法独自离开各自的生境。', law: '生命不能无条件离开自己的生境；跨界需要兼容的共生支持。', image: 'assets/world/mother-lake.webp', alt: '幽光母湖与浮空石岛' },
  altar: { kicker: 'NODE-07 // CONTAINMENT ANCHOR', title: '被钉死的，不是石头。', copy: '古代石钉与现代压制锚，将活体节点锁在湖心。城市每一次加压复位，都在伤害另一个世界的生命。', law: '应急断锁需损耗个人返程红核，且仅能局部释放一处固定锁。', image: 'assets/world/mother-lake.webp', alt: '母湖与浮空石岛的静态导览' },
  temple: { kicker: 'THE DEEP ARCHIPELAGO', title: '薄雾深处，还有群岛。', copy: '藤蔓巨柱与伞菌林的深处，更多浮岛仍被编号锁链钉死。解开07号锁，只是开始。', law: '既不能继续囚禁活体，也不能放任街区暴露；只能逐区寻找替代方案。', image: 'assets/world/temple.webp', alt: '远古藤蔓巨柱神殿与荧光菌林的场景概念图' }
};
let selectedPlace = 'lake';

function emitScene(scene) { document.dispatchEvent(new CustomEvent('terra:scene', { detail: scene })); }
function choosePlace(key) {
  const place = places[key];
  if (!place) return;
  selectedPlace = key;
  document.querySelectorAll('[data-place]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.place === key)));

  document.querySelector('#place-title').textContent = place.title;
  document.querySelector('#place-title').style.whiteSpace = 'pre-line';
  document.querySelector('#place-copy').textContent = place.copy;

  emitScene(key);

}
document.querySelectorAll('[data-place]').forEach(button => button.addEventListener('click', () => choosePlace(button.dataset.place)));

// The chapter crossing the reading line determines automatic music. Merely scrolling never starts audio.
const scoredSections = [...document.querySelectorAll('[data-score-scene]')];
function sceneAtReadingLine() {
  const line = innerHeight * .45;
  const section = scoredSections.find(item => { const rect = item.getBoundingClientRect(); return rect.top <= line && rect.bottom > line; });
  if (section) emitScene(section.id === 'atlas' ? selectedPlace : section.dataset.scoreScene);
}
let sceneFrame = false;
function queueScene() {
  if (sceneFrame) return;
  sceneFrame = true;
  requestAnimationFrame(() => { sceneFrame = false; sceneAtReadingLine(); });
}
addEventListener('scroll', queueScene, { passive: true });
addEventListener('resize', queueScene, { passive: true });
sceneAtReadingLine();

const lightbox = document.querySelector('#lightbox');
const largeImage = lightbox.querySelector('img');
let imageRevision = 0;
document.querySelectorAll('[data-image]').forEach(button => button.addEventListener('click', () => {
  const request = ++imageRevision;
  document.querySelector('#lightbox-title').textContent = button.dataset.title;
  largeImage.hidden = true;
  largeImage.alt = '';
  largeImage.onload = () => { if (request === imageRevision && lightbox.open) largeImage.hidden = false; };
  largeImage.onerror = () => { if (request === imageRevision) document.querySelector('#lightbox-title').textContent = '图片暂未加载，请关闭后重试'; };
  largeImage.src = button.dataset.image;
  largeImage.alt = button.dataset.title;
  lightbox.showModal();
}));
document.querySelector('#close-lightbox').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('close', () => { ++imageRevision; });
lightbox.addEventListener('click', event => {
  if (event.target !== lightbox) return;
  const rect = lightbox.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) lightbox.close();
});

const reels = document.querySelectorAll('.reels video');
reels.forEach(video => video.addEventListener('play', () => {
  reels.forEach(other => { if (other !== video) other.pause(); });
}));
