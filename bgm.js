/* 다사고 SDGs 학술제 배경음악
   음원 파일 없이 브라우저가 그 자리에서 연주하는 자작 음악(Web Audio)이라 저작권 문제가 없습니다.
   C장조의 잔잔한 화음(Cmaj7 - Am7 - Fmaj7 - G6) 위에 오르골 같은 5음 음계 선율이 무작위로 흐릅니다.
   사용: <button data-bgm>…</button> 를 두고 이 파일을 불러오면 켜기/끄기 버튼이 됩니다. */
(() => {
  const KEY = 'dasa-bgm';
  const CHORDS = [ // [베이스, 화음들] (MIDI 번호)
    [48, [60, 64, 67, 71]], // Cmaj7
    [45, [57, 60, 64, 67]], // Am7
    [41, [53, 57, 60, 64]], // Fmaj7
    [43, [55, 59, 62, 64]], // G6
  ];
  const MEL = [72, 74, 76, 79, 81, 84]; // C 5음 음계
  const BAR = 6.4, BEAT = BAR / 8;      // 한 화음 6.4초, 8분음 0.8초
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  let ctx = null, master, padBus, bellBus, timer = null, nextBar = 0, ci = 0, on = false, lastMel = 76;

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    const dry = ctx.createGain(); dry.gain.value = 0.75;
    const wet = ctx.createGain(); wet.gain.value = 0.5;
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 3.5), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    conv.buffer = ir;
    const mix = ctx.createGain();
    mix.connect(dry); mix.connect(conv); conv.connect(wet);
    dry.connect(comp); wet.connect(comp); comp.connect(master); master.connect(ctx.destination);
    padBus = ctx.createBiquadFilter(); padBus.type = 'lowpass'; padBus.frequency.value = 900; padBus.connect(mix);
    bellBus = ctx.createBiquadFilter(); bellBus.type = 'lowpass'; bellBus.frequency.value = 3200; bellBus.connect(mix);
    return true;
  }

  function tone(m, t, dur, type, peak, atk, rel, bus) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + atk);
    g.gain.setValueAtTime(peak, t + Math.max(atk, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.05);
  }

  function bar(t) {
    const [bass, notes] = CHORDS[ci % CHORDS.length];
    tone(bass, t, BAR + 1.2, 'sine', 0.10, 1.2, 2.5, padBus);
    notes.forEach((m, i) => tone(m, t + i * 0.06, BAR + 1.6, 'triangle', 0.035, 2.2, 3, padBus));
    for (let b = 0; b < 8; b++) {
      if (Math.random() > (b % 2 ? 0.22 : 0.45)) continue;
      const cand = MEL.filter(m => Math.abs(m - lastMel) <= 5);
      const m = cand[Math.floor(Math.random() * cand.length)] || 76; lastMel = m;
      const tt = t + b * BEAT + Math.random() * 0.03;
      tone(m, tt, 2.2, 'sine', 0.05, 0.01, 2.1, bellBus);
      tone(m + 12, tt, 1.2, 'sine', 0.012, 0.01, 1.1, bellBus);
    }
    ci++;
  }

  function sched() { while (nextBar < ctx.currentTime + 1.5) { bar(nextBar); nextBar += BAR; } }

  function start() {
    if (!ctx && !build()) return;
    ctx.resume();
    if (nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.1;
    sched(); clearInterval(timer); timer = setInterval(sched, 250);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.6, ctx.currentTime + 2.5);
  }
  function stop() {
    if (!ctx) return;
    clearInterval(timer); timer = null;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    setTimeout(() => { if (!on) ctx.suspend(); }, 900);
  }

  function paint() {
    document.querySelectorAll('[data-bgm]').forEach(b => {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('bgm-on', on);
      b.innerHTML = '<span aria-hidden="true">♪</span><span class="t"> ' + (on ? '음악 끄기' : '음악 켜기') + '</span>';
      b.setAttribute('aria-label', on ? '배경음악 끄기' : '배경음악 켜기');
      b.title = on ? '배경음악 끄기' : '잔잔한 배경음악 켜기';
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
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    document.hidden ? ctx.suspend() : ctx.resume();
  });
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', paint) : paint();
  window.DASA_BGM = { set, get on() { return on; } };
})();
