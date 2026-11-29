// Visualization for the Skating Matador player, low to high: red circle, purple "!", green
// square, orange "?", blue triangle. Lives next to index.html, which loads it on desktop only.
// Uses the page's `media` (the audio element) and `desktop` (the screen test).
(() => {
const style = document.createElement('style');
style.textContent = `
#viz{display:none}
@media (min-width:900px) and (min-height:620px) and (hover:hover) and (pointer:fine){
  #player{max-width:max(240px,calc(100vh - 322px));overflow-x:hidden}
  #viz{display:flex;justify-content:center;align-items:center;justify-content:center;gap:48px;height:116px;position:relative;z-index:1;pointer-events:none}
  #viz i{flex:none;width:60px;height:60px;transform-origin:50% 50%;will-change:transform}
  #viz .circle{background:#e0303a;border-radius:50%}
  #viz .square{background:#2fbf5a}
  #viz .triangle{background:#3a6ff0;clip-path:polygon(50% 0,100% 100%,0 100%);
    height:52px;transform-origin:50% 66.667%;position:relative;top:-8.7px}   /* equilateral, turning about its own centre */
  /* 60% of the others, dropped into the gaps: the margins give back all the room they would take */
  #viz .bang,#viz .ask{width:36px;height:36px;margin:0 -42px;position:relative;z-index:1}
  #viz svg{display:block;width:100%;height:100%;overflow:visible}
  #viz .bang{color:#9b4de0}
  #viz .ask{color:#f28c28}
}
`;
document.head.append(style);
const box = document.createElement('div');
box.id = 'viz'; box.setAttribute('aria-hidden', 'true');
const dot = '<circle cx="30" cy="52" r="8.5"/>';
const mark = path => `<svg viewBox="0 0 60 60" fill="currentColor">${path}${dot}</svg>`;
box.innerHTML = '<i class="circle"></i>'
  + `<i class="bang">${mark('<path d="M18 0h24l-7 40h-10z"/>')}</i>`
  + '<i class="square"></i>'
  + `<i class="ask">${mark('<path d="M16 17c0-9 6-13 14-13s14 5 14 13c0 11-14 10-14 24" fill="none" stroke="currentColor" stroke-width="13"/>')}</i>`
  + '<i class="triangle"></i>';
document.querySelector('#player').append(box);

// Hz, in screen order: circle, !, square, ?, triangle. The marks take the gaps between the others.
const bands = [[40, 160], [160, 255], [255, 1800], [1800, 4000], [4000, 12000]];
// Each turns at a very slightly different rate, so they slide out of step: per 25 s of music
// each gains or loses this many frames (at 60 a second) on the circle. Screen order.
const DRIFT = [0, 2, -1, 3, 1];
const shapes = [...document.querySelectorAll('#viz i')].map((el, i) => ({ el, band: bands[i], spin: i % 2 ? -1 : 1, rate: 1 + DRIFT[i] / 60 / 25, peak: -100, usual: -100, size: 0, speed: 0 }));
const TURN = 13000;                         // ms for one full turn, while the music plays
let audio = null, analyser = null, spectrum, drawing = 0, played = 0, last = 0, live = 0;      // live: 0 at rest .. 1 playing
// scale while playing, from quiet to a full hit: [width, height]
const LOW = [0.6, 0.6], HIGH = [1.86, 1.56];

// Only from a click or key press, and the sound is rerouted only once the audio engine
// is really running: routing into a sleeping one would silence the player.
async function listen() {
  if (!desktop.matches || !window.AudioContext) return;
  audio ||= new AudioContext();
  if (audio.state !== 'running') await audio.resume();
  if (analyser || audio.state !== 'running') return;
  analyser = audio.createAnalyser();
  analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.5;
  spectrum = new Float32Array(analyser.frequencyBinCount);
  audio.createMediaElementSource(media).connect(analyser).connect(audio.destination);
  draw();
}
addEventListener('pointerdown', listen, true);
addEventListener('keydown', listen, true);

function draw() {
  cancelAnimationFrame(drawing);
  if (!analyser) return;
  analyser.getFloatFrequencyData(spectrum);
  const hz = audio.sampleRate / analyser.fftSize;
  let moving = false;
  const now = performance.now();
  if (!media.paused && last) played += Math.min(now - last, 100);   // ms of turning so far
  last = media.paused ? 0 : now;
  live += ((media.paused ? 0 : 1) - live) * 0.15;      // ease between resting size and playing range
  if (live > 0.002 && media.paused) moving = true;
  for (const s of shapes) {
    const from = Math.round(s.band[0] / hz), to = Math.round(s.band[1] / hz);
    let power = 0;
    for (let i = from; i <= to; i++) power += 10 ** (spectrum[i] / 10);
    const db = 10 * Math.log10(power / (to - from + 1));
    s.peak = Math.max(db, s.peak - 0.15, -100);          // follows the song's own loudness
    if (db > -100) s.usual += (db - s.usual) * 0.04;     // recent average: only what rises above it bops
    const hit = media.paused || !(db > -100) ? 0 : Math.min(1, Math.max(0, (db - s.usual) / Math.max(6, s.peak - s.usual)));
    s.speed = (s.speed + (hit - s.size) * 0.35) * 0.6;   // a spring, for the squish
    s.size += s.speed;
    const [x, y] = LOW.map((low, k) => 1 - live + live * (low + s.size * (HIGH[k] - low)));
    s.el.style.transform = `scale(${x}, ${y}) rotate(${s.spin * (played * s.rate / TURN * 360 % 360)}deg)`;   // squish stays level
    if (Math.abs(s.size) > 0.002 || Math.abs(s.speed) > 0.002) moving = true;
  }
  if (!media.paused || moving) drawing = requestAnimationFrame(draw);
}
media.addEventListener('playing', () => { listen(); draw(); });
})();
