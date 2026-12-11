const lightbox = document.querySelector('#lightbox');
for (const button of document.querySelectorAll('[data-image]')) {
  button.addEventListener('click', () => {
    lightbox.querySelector('img').src = button.dataset.image;
    lightbox.querySelector('img').alt = button.dataset.title;
    document.querySelector('#lightbox-title').textContent = button.dataset.title;
    lightbox.showModal();
  });
}
document.querySelector('#close-lightbox').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const heroImage = hero.querySelector('.hero-photo img');
const heroVideo = document.querySelector('#hero-video');
const aperture = hero.querySelector('.hero-reveal');
const canPlayHero = () => !reduced.matches && !document.hidden && hero.getBoundingClientRect().bottom >= innerHeight * .65;

function positionLight() {
  const { width, height } = heroImage.getBoundingClientRect();
  if (!heroImage.naturalWidth || !width || !height) return;
  const scale = Math.max(width / heroImage.naturalWidth, height / heroImage.naturalHeight);
  const w = heroImage.naturalWidth * scale;
  const h = heroImage.naturalHeight * scale;
  aperture.style.setProperty('--light-x', `${(width - w) * .64 + w * .647}px`);
  aperture.style.setProperty('--light-y', `${(height - h) * .39 + h * .401}px`);
}
function stopHeroVideo() {
  heroVideo.pause();
  heroVideo.classList.remove('is-playing');
}
heroVideo.addEventListener('playing', () => {
  if (canPlayHero()) heroVideo.classList.add('is-playing');
  else stopHeroVideo();
});
heroVideo.addEventListener('error', stopHeroVideo);
reduced.addEventListener('change', () => { if (reduced.matches) stopHeroVideo(); });

function startReveal() {
  if (!canPlayHero() || window.scrollY > 24 || (location.hash && location.hash !== '#cover')) return;
  heroVideo.src = heroVideo.dataset.src;
  heroVideo.preload = 'auto';
  if (!heroImage.naturalWidth) {
    heroVideo.play().catch(stopHeroVideo);
    return;
  }
  positionLight();
  hero.classList.add('is-revealing');
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    hero.classList.remove('is-revealing');
    if (canPlayHero()) heroVideo.play().catch(stopHeroVideo);
  };
  hero.addEventListener('animationend', event => { if (event.animationName === 'terra-title' && event.target.matches('em')) finish(); });
  setTimeout(finish, 1600);
}
if (heroImage.complete) startReveal();
else {
  heroImage.addEventListener('load', startReveal, { once: true });
  heroImage.addEventListener('error', startReveal, { once: true });
}
window.addEventListener('resize', positionLight, { passive: true });

// One shared player keeps the personal track and ambient controls synchronized.
const song = document.querySelector('#theme-song');
const musicToggle = document.querySelector('#music-toggle');
const musicLabel = document.querySelector('#music-label');
let awaitingGesture = true;
let userPaused = false;
song.volume = 0.38;
function syncMusic() {
  const playing = !song.paused;
  musicToggle.setAttribute('aria-pressed', String(playing));
  musicToggle.setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
  musicToggle.classList.toggle('playing', playing);
  musicLabel.textContent = playing ? '她的歌，正在播放' : '听见她的歌';
}
async function startMusic() {
  try {
    await song.play();
    awaitingGesture = false;
  } catch {
    syncMusic();
  }
}
musicToggle.addEventListener('click', () => {
  awaitingGesture = false;
  if (song.paused) { userPaused = false; startMusic(); }
  else { userPaused = true; song.pause(); }
});
song.addEventListener('play', () => { awaitingGesture = false; userPaused = false; syncMusic(); });
song.addEventListener('pause', () => { if (!song.ended) userPaused = true; syncMusic(); });
song.addEventListener('error', () => { musicLabel.textContent = '歌曲暂未加载，请重试'; });
function firstInteraction(event) {
  if (!awaitingGesture || userPaused || event.target.closest('#music-toggle, audio, video, a[href="wardrobe.html"]')) return;
  if (event.type === 'keydown' && !['Enter', ' '].includes(event.key)) return;
  startMusic();
}
document.addEventListener('click', firstInteraction);
document.addEventListener('keydown', firstInteraction);
startMusic();

// A stage performance takes over the soundtrack until the visitor starts music again.
const danceVideo = document.querySelector('#dance-video');
song.addEventListener('play', () => { if (danceVideo && !danceVideo.paused) danceVideo.pause(); });
danceVideo?.addEventListener('play', () => { awaitingGesture = false; song.pause(); });
