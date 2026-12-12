(() => {
  const tracks = {
    dreamy: { title: 'Dreamy', src: 'assets/scores/Dreamy.mp3', volume: .32 },
    underearth: { title: 'Underearth', src: 'assets/scores/Underearth.mp3', volume: .32 },
    lake: { title: '母湖 · 潮汐微光', src: 'assets/scores/lake.mp3', volume: .72 },
    altar: { title: '石坛 · 地脉之下', src: 'assets/scores/altar.mp3', volume: .72 },
    temple: { title: '神殿 · 林间回声', src: 'assets/scores/temple.mp3', volume: .72 },
    wardrobe: { title: '衣帽间 · 私语', src: 'assets/scores/wardrobe.mp3', volume: .72 },
    song: { title: 'Stay Where the Light Is', src: 'assets/stay-where-the-light-is.mp3', volume: .3 }
  };
  const toggle = document.querySelector('#audio-toggle');
  const select = document.querySelector('#score-mode');
  const status = document.querySelector('#score-status');
  const players = [document.querySelector('#scene-audio-a'), document.querySelector('#scene-audio-b')];
  if (!toggle || !select || !status || players.some(player => !player)) return;
  let scene = document.body.dataset.audioScene || 'lake';
  let enabled = false;
  let waitingForGesture = false;
  let suspended = false;
  const reels = [...document.querySelectorAll('video')].filter(v => v.id === 'dance-video' || v.id === 'change-video');
  const reelPlaying = () => reels.some(v => !v.paused && !v.ended);
  let revision = 0;
  let fadeFrame = 0;
  let selectedTrack = '';
  let loadingTrack = '';
  const keyForScene = () => select.value === 'auto' ? scene : select.value;
  const currentTrack = () => tracks[keyForScene()] || tracks.lake;

  function update(message) {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? '关闭声音' : '开启声音';
    status.textContent = message || `${enabled ? (select.value === 'auto' ? '随场景' : '手动选曲') : '声音关闭'} · ${currentTrack().title}`;
  }
  function stop(message) {
    waitingForGesture = false;
    suspended = false;
    enabled = false;
    ++revision;
    cancelAnimationFrame(fadeFrame);
    players.forEach(player => { player.pause(); player.volume = 0; });
    selectedTrack = '';
    loadingTrack = '';
    update(message);
  }
  async function changeTrack() {
    const key = keyForScene();
    if (!enabled || suspended) { update(); return; }
    if ((selectedTrack === key && !loadingTrack) || loadingTrack === key) { update(); return; }
    const request = ++revision;
    cancelAnimationFrame(fadeFrame);
    loadingTrack = key;
    // Keep the louder layer if a new scene interrupts an unfinished crossfade.
    const outgoing = [...players].filter(player => !player.paused).sort((a,b) => b.volume-a.volume)[0];
    const incoming = players.find(player => player !== outgoing) || players[0];
    incoming.pause();
    incoming.dataset.request = String(request);
    incoming.volume = outgoing ? 0 : .01;
    incoming.src = currentTrack().src;
    incoming.loop = true;
    incoming.load();
    update(`正在进入 · ${currentTrack().title}`);
    try {
      await incoming.play();
      if (request !== revision || !enabled) {
        if (incoming.dataset.request === String(request)) incoming.pause();
        return;
      }
      selectedTrack = key;
      loadingTrack = '';
      const destinationVolume = tracks[key].volume;
      const fromVolume = outgoing?.volume || 0;
      const start = performance.now();
      const fade = now => {
        if (request !== revision) return;
        // The first RAF timestamp can precede performance.now() in its scheduling task.
        const fraction = Math.max(0, Math.min(1, (now-start)/850));
        incoming.volume = Math.max(0, Math.min(1, Math.sin(fraction*Math.PI/2)*destinationVolume));
        if (outgoing) outgoing.volume = Math.max(0, Math.min(1, Math.cos(fraction*Math.PI/2)*fromVolume));
        if (fraction < 1) fadeFrame = requestAnimationFrame(fade);
        else { if (outgoing) outgoing.pause(); update(); }
      };
      fadeFrame = requestAnimationFrame(fade);
    } catch (error) {
      if (request !== revision) return;
      stop('配乐未能播放，请点击开启声音重试');
      waitingForGesture = error.name === 'NotAllowedError';
      if (waitingForGesture) update('点击页面开启配乐');
    }
  }
  toggle.addEventListener('click', () => {
    if (enabled) { stop(); return; }
    waitingForGesture = false;
    suspended = false;
    document.querySelectorAll('video').forEach(video => { if (!video.muted) video.pause(); });
    enabled = true;
    changeTrack();
  });
  select.addEventListener('change', () => { changeTrack(); });
  document.addEventListener('terra:scene', event => {
    if (!tracks[event.detail] || scene === event.detail) return;
    scene = event.detail;
    if (select.value === 'auto') changeTrack();
  });
  // Some browsers defer audible playback until a trusted gesture.
  function unlock(event) {
    if (!waitingForGesture || document.hidden || reelPlaying() ||
        event.target.closest('.sound-menu, video, audio')) return;
    waitingForGesture = false;
    enabled = true;
    changeTrack();
  }
  document.addEventListener('click', unlock);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') unlock(event);
  });
  document.querySelectorAll('video').forEach(video => {
    if (!reels.includes(video)) {
      video.addEventListener('play', () => { if (!video.muted) stop(); });
      return;
    }
    video.addEventListener('play', () => {
      if (!enabled || suspended) return;
      suspended = true;
      ++revision;
      cancelAnimationFrame(fadeFrame);
      players.forEach(player => player.pause());
      loadingTrack = '';
      update('视频播放中 · 配乐暂停');
    });
    video.addEventListener('pause', async () => {
      if (!suspended || !enabled || document.hidden || reelPlaying()) return;
      suspended = false;
      const key = keyForScene();
      const player = players.find(p => p.getAttribute('src') === currentTrack().src);
      if (key !== selectedTrack || !player) {
        selectedTrack = '';
        changeTrack();
        return;
      }
      const request = ++revision;
      player.dataset.request = String(request);
      player.volume = tracks[key].volume;
      try {
        await player.play();
        if (request === revision) update();
      } catch {
        if (request === revision) stop('配乐暂停，点击开启声音继续');
      }
    });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && enabled) stop(); });
  addEventListener('pagehide', () => stop());
  players.forEach(player => player.addEventListener('error', () => {
    if (enabled && player.dataset.request === String(revision)) stop('配乐暂未加载，点击开启声音重试');
  }));
  // Start with the current chapter. Respect a manual stop for this visit.
  players.forEach(player => { player.autoplay = false; player.pause(); player.volume = 0; });
  enabled = !document.hidden;
  if (enabled) changeTrack();
  else update();
})();
