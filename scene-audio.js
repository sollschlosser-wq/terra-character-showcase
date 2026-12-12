(() => {
  const tracks = {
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
    if (!enabled) { update(); return; }
    if ((selectedTrack === key && !loadingTrack) || loadingTrack === key) { update(); return; }
    const request = ++revision;
    cancelAnimationFrame(fadeFrame);
    loadingTrack = key;
    // Keep the louder layer if a new scene interrupts an unfinished crossfade.
    const outgoing = [...players].filter(player => !player.paused).sort((a,b) => b.volume-a.volume)[0];
    const incoming = players.find(player => player !== outgoing) || players[0];
    incoming.pause();
    incoming.dataset.request = String(request);
    incoming.volume = 0;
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
    } catch {
      if (request === revision) stop('配乐未能播放，请点击开启声音重试');
    }
  }
  toggle.addEventListener('click', () => {
    if (enabled) { stop(); return; }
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
  document.addEventListener('terra:entrance-sound', () => stop('视频播放中 · 场景配乐已关闭'));
  // Only the dedicated sound button enables audio. Scrolls and ordinary clicks stay silent.
  document.querySelectorAll('video').forEach(video => video.addEventListener('play', () => { if (!video.muted) stop('视频播放中 · 场景配乐已关闭'); }));
  document.addEventListener('visibilitychange', () => { if (document.hidden && enabled) stop(); });
  addEventListener('pagehide', () => stop());
  players.forEach(player => player.addEventListener('error', () => {
    if (enabled && player.dataset.request === String(revision)) stop('配乐暂未加载，点击开启声音重试');
  }));
  // Never persist or restore the enabled state between page visits.
  players.forEach(player => { player.autoplay = false; player.pause(); player.volume = 0; });
  update();
})();
