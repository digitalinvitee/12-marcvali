/* "12 Wishes": original score, 68 BPM, 3/4. The full piece is rendered by tools/render-music.js;
   if the file cannot be loaded, a short live-synthesised version of the same theme plays. No autoplay. */
window.Sound = (() => {
  const BEAT = 60 / 68;
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  // [beat, midi, length in beats]; eight bars in D major
  const MELODY = [[0,78,2],[2,76,1],[3,74,2],[5,69,1],[6,71,1],[7,74,1],[8,76,1],[9,73,3],
                  [12,78,2],[14,81,1],[15,79,2],[17,76,1],[18,74,1],[19,73,1],[20,71,1],[21,74,3]];
  const BASS = [[0,50,57],[3,54,57],[6,47,54],[9,45,52],[12,50,57],[15,43,50],[18,45,52],[21,50,57]];
  const LOOP = 24 * BEAT;

  const FILE = 'audio/12-wishes.m4a', FILE_LOOP = 106.4363;   // seconds until the next pass starts under the last echo

  let ctx = null, master = null, space = null, music = null, timer = 0, nextLoop = 0, playing = false, score = null;
  const enabled = () => !!Store.settings().sound;

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = .5; master.connect(ctx.destination);
    // effects ring in a small room: decaying noise as an impulse
    const length = Math.floor(ctx.sampleRate * 2.4), impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = impulse.getChannelData(c); let low = 0; for (let i = 0; i < length; i++) { low += ((Math.random() * 2 - 1) - low) * .45; d[i] = low * Math.exp(-i / ctx.sampleRate * 2.6); } }
    const hall = ctx.createConvolver(), wet = ctx.createGain();
    hall.buffer = impulse; wet.gain.value = .55;
    space = ctx.createGain(); space.connect(master); space.connect(hall).connect(wet).connect(master);
    return true;
  }

  function tone(dest, freq, at, dur, peak, type = 'sine', attack = .02) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, at + dur);
    osc.connect(gain).connect(dest);
    osc.start(at); osc.stop(at + dur + .05);
  }

  /* soft "felt" note: fundamental plus two quiet partials */
  function felt(dest, midi, at, dur, peak) {
    tone(dest, hz(midi), at, dur, peak, 'triangle');
    tone(dest, hz(midi) * 2.001, at, dur * .6, peak * .18);
    tone(dest, hz(midi) * 3.003, at, dur * .3, peak * .05);
  }
  const bell = (midi, at, peak, dur = 2.4) => {
    [[1, 1], [2.76, .25], [5.4, .08]].forEach(([r, a]) => tone(space, hz(midi) * r, at, dur / r ** .5, peak * a, 'sine', .005));
  };

  function scheduleLoop(t) {
    MELODY.forEach(([b, n, len]) => felt(music, n, t + b * BEAT, len * BEAT + 1.2, .12));
    BASS.forEach(([b, root, fifth]) => {
      felt(music, root, t + b * BEAT, 3 * BEAT + .8, .09);
      felt(music, fifth, t + (b + 1) * BEAT, 2 * BEAT, .04);
      tone(music, hz(root + 12), t + b * BEAT, 3 * BEAT + 1, .022, 'sine', 1.2);
    });
  }

  const loadScore = () => score ||= fetch(FILE).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(data => ctx.decodeAudioData(data)).catch(() => null);

  async function start() {
    if (playing || !enabled() || document.hidden || !init()) return;
    ctx.resume();
    playing = true;
    const mine = music = ctx.createGain();
    music.connect(master);
    const buffer = await loadScore();
    if (!playing || music !== mine) return;
    music.gain.setValueAtTime(0, ctx.currentTime);
    music.gain.linearRampToValueAtTime(buffer ? 1.15 : 1, ctx.currentTime + 1.6);
    nextLoop = ctx.currentTime + .1;
    const pump = () => {
      if (nextLoop - ctx.currentTime > 2) return;
      if (buffer) { const s = ctx.createBufferSource(); s.buffer = buffer; s.connect(mine); s.start(nextLoop); nextLoop += FILE_LOOP; }
      else { scheduleLoop(nextLoop); nextLoop += LOOP; }
    };
    pump();
    timer = setInterval(pump, 500);
  }

  function stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    const old = music;
    old.gain.setTargetAtTime(0, ctx.currentTime, .15);
    setTimeout(() => old.disconnect(), 900);   // sources left without an output are silent and end on their own
  }

  const effects = {
    step: t => bell(81, t, .05),
    save: t => { bell(86, t, .09); bell(93, t + .12, .05); },
    complete: t => [62, 69, 74, 78].forEach((n, i) => felt(space, n, t + i * .09, 3, .1)),
    lentils: t => { for (let i = 0; i < 34; i++) { const at = t + Math.pow(i / 34, 1.3) * 1.1 + Math.random() * .03; tone(space, hz(90 + Math.random() * 20), at, .05 + Math.random() * .06, .012 + Math.random() * .014, 'triangle', .002); } },
    fulfill: t => [74, 78, 81, 86].forEach((n, i) => bell(n, t + i * .16, .07, 3))
  };

  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  // A remembered "on" preference resumes only after the first gesture.
  addEventListener('pointerdown', () => start(), { once: true });

  return {
    enabled,
    play(name) { if (enabled() && init()) { ctx.resume(); effects[name](ctx.currentTime + .02); } },
    toggle() {
      const on = !enabled();
      if (!Store.commit((_, s) => { s.sound = on; })) return enabled();
      on ? start() : stop();
      return on;
    }
  };
})();
