/* 다사고 SDGs 학술제 배경음악 — 첨부 음원 5곡을 차례대로 반복 재생
   사용: <button data-bgm>…</button> 를 두고 이 파일을 불러오면 켜기/끄기 버튼이 됩니다.
   페이지를 옮겨도 듣던 곡과 위치를 기억했다가 이어서 재생합니다. */
(() => {
  const KEY = 'dasa-bgm', POS = 'dasa-bgm-pos';
  const TRACKS = ['audio/bgm1.mp3', 'audio/bgm2.mp3', 'audio/bgm3.mp3', 'audio/bgm4.mp3', 'audio/bgm5.mp3'];
  const VOL = 0.45;
  const a = new Audio(); a.preload = 'none'; a.volume = VOL;
  let idx = 0, on = false, fade = null, seekTo = 0;
  try { const p = JSON.parse(localStorage.getItem(POS) || 'null'); if (p && TRACKS[p.i]) { idx = p.i; seekTo = p.t || 0; } } catch (e) {}

  function load(i) { idx = (i + TRACKS.length) % TRACKS.length; a.src = TRACKS[idx]; }
  function save() { try { localStorage.setItem(POS, JSON.stringify({ i: idx, t: a.currentTime || 0 })); } catch (e) {} }
  function ramp(to, ms, done) {
    clearInterval(fade); const from = a.volume, t0 = performance.now();
    fade = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / ms); try { a.volume = from + (to - from) * k; } catch (e) {} if (k >= 1) { clearInterval(fade); done && done(); } }, 50);
  }
  a.addEventListener('ended', () => { load(idx + 1); seekTo = 0; a.play().catch(() => {}); });
  a.addEventListener('loadedmetadata', () => { if (seekTo > 0 && seekTo < a.duration - 1) a.currentTime = seekTo; seekTo = 0; });
  a.addEventListener('error', () => { if (on) { load(idx + 1); a.play().catch(() => {}); } });

  function start() {
    if (!a.src) load(idx);
    a.volume = 0; a.play().then(() => ramp(VOL, 1500)).catch(() => { on = false; paint(); });
  }
  function stop() { ramp(0, 600, () => { a.pause(); save(); }); }

  function paint() {
    document.querySelectorAll('[data-bgm]').forEach(b => {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('bgm-on', on);
      b.innerHTML = '<span aria-hidden="true">♪</span><span class="t"> ' + (on ? '음악 끄기' : '음악 켜기') + '</span>';
      b.setAttribute('aria-label', on ? '배경음악 끄기' : '배경음악 켜기');
      b.title = on ? '배경음악 끄기' : '배경음악 켜기';
    });
  }
  function set(v) {
    on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {}
    v ? start() : stop(); paint();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-bgm]');
    if (b) { e.preventDefault(); set(!on); }
  });
  // 이전 페이지에서 켜 두었다면, 이 페이지의 첫 터치·클릭·키 입력 때 이어서 재생 (브라우저 자동재생 규칙)
  let want = false; try { want = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (want) {
    const resume = e => {
      if (e.target.closest && e.target.closest('[data-bgm]')) return;
      removeEventListener('pointerdown', resume, true); removeEventListener('keydown', resume, true);
      if (!on) set(true);
    };
    addEventListener('pointerdown', resume, true); addEventListener('keydown', resume, true);
  }
  addEventListener('pagehide', () => { if (a.src) save(); });
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', paint) : paint();
  window.DASA_BGM = { set, get on() { return on; }, get track() { return idx + 1; }, audio: a };
})();
